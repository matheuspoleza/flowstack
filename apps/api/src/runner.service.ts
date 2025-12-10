import { Injectable, Logger } from '@nestjs/common';
import type {
  Workflow,
  WorkflowNode,
  RunResult,
  StepResult,
  HttpNodeConfig,
  ExecutionContext,
  EmailNodeConfig,
  WebhookNodeConfig,
} from '@flowstack/domain';

@Injectable()
export class RunnerService {
  private readonly logger = new Logger(RunnerService.name);

  async executeWorkflow(
    workflow: Workflow,
    initialInput?: unknown
  ): Promise<RunResult> {
    const runId = crypto.randomUUID();
    const steps: StepResult[] = [];
    const startedAt = new Date().toISOString();

    // Contexto de execução que passa entre os nós
    const context: ExecutionContext = {
      vars: {},
      lastResponse: undefined,
      input: initialInput,
    };

    // Encontra o nó start
    const startNode = workflow.nodes.find((n) => n.kind === 'start');
    if (!startNode) {
      return {
        runId,
        workflowId: workflow.id,
        status: 'error',
        steps: [],
        startedAt,
        finishedAt: new Date().toISOString(),
        finalContext: context,
      };
    }

    // Executa em ordem seguindo as connections
    let currentNodeId: string | null = startNode.id;

    while (currentNodeId) {
      const node = workflow.nodes.find((n) => n.id === currentNodeId);
      if (!node) break;

      const stepResult = await this.executeNode(node, context);
      steps.push(stepResult);

      if (stepResult.status === 'error') {
        return {
          runId,
          workflowId: workflow.id,
          status: 'error',
          steps,
          startedAt,
          finishedAt: new Date().toISOString(),
          finalContext: context,
        };
      }

      // Atualiza contexto com o output do nó
      context.lastResponse = stepResult.output;

      // Encontra próximo nó
      const connection = workflow.connections.find(
        (c) => c.fromNodeId === currentNodeId
      );
      currentNodeId = connection?.toNodeId ?? null;
    }

    return {
      runId,
      workflowId: workflow.id,
      status: 'success',
      steps,
      startedAt,
      finishedAt: new Date().toISOString(),
      finalContext: context,
    };
  }

  private async executeNode(
    node: WorkflowNode,
    context: ExecutionContext
  ): Promise<StepResult> {
    const startedAt = new Date().toISOString();
    const inputSnapshot = structuredClone(context);

    try {
      let output: unknown = context.lastResponse;

      switch (node.kind) {
        case 'http':
          output = await this.executeHttpNode(node, context);
          break;
        case 'delay':
          await this.executeDelayNode(node);
          break;
        case 'log':
          this.executeLogNode(node, context);
          break;
        case 'transform':
          output = this.executeTransformNode(node, context);
          break;
        case 'email':
          output = this.executeEmailNode(node, context);
          break;
        case 'webhook':
          output = this.executeWebhookNode(node, context);
          break;
        case 'start':
        case 'step':
        case 'end':
        default:
          // Pass-through
          break;
      }

      return {
        nodeId: node.id,
        kind: node.kind,
        label: node.label,
        status: 'success',
        startedAt,
        finishedAt: new Date().toISOString(),
        input: inputSnapshot.lastResponse,
        output,
        contextSnapshot: structuredClone(context),
      };
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : String(err);
      this.logger.error(`Error executing node ${node.id}: ${errorMessage}`);

      return {
        nodeId: node.id,
        kind: node.kind,
        label: node.label,
        status: 'error',
        startedAt,
        finishedAt: new Date().toISOString(),
        input: inputSnapshot.lastResponse,
        error: errorMessage,
        contextSnapshot: structuredClone(context),
      };
    }
  }

  private async executeHttpNode(
    node: WorkflowNode,
    context: ExecutionContext
  ): Promise<unknown> {
    const config = node.config as HttpNodeConfig | undefined;
    if (!config?.url) {
      throw new Error('HTTP node requires a URL');
    }

    // Substitui variáveis na URL e body
    const url = this.interpolate(config.url, context);
    const body = config.body ? this.interpolate(config.body, context) : undefined;

    const controller = new AbortController();
    const timeout = setTimeout(
      () => controller.abort(),
      config.timeout ?? 30000
    );

    try {
      const response = await fetch(url, {
        method: config.method ?? 'GET',
        headers: config.headers ?? {},
        body: config.method !== 'GET' ? body : undefined,
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      let data: unknown;

      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        data = await response.text();
      }

      return {
        status: response.status,
        statusText: response.statusText,
        headers: Object.fromEntries(response.headers.entries()),
        data,
      };
    } finally {
      clearTimeout(timeout);
    }
  }

  private async executeDelayNode(node: WorkflowNode): Promise<void> {
    const config = node.config as { delayMs?: number } | undefined;
    const delayMs = config?.delayMs ?? 1000;
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  private executeLogNode(node: WorkflowNode, context: ExecutionContext): void {
    const config = node.config as { message?: string } | undefined;
    const message = config?.message ?? '';
    const interpolated = this.interpolate(message, context);
    this.logger.log(`[LOG NODE ${node.id}] ${interpolated}`, {
      vars: context.vars,
      lastResponse: context.lastResponse,
    });
  }

  private executeTransformNode(
    node: WorkflowNode,
    context: ExecutionContext
  ): unknown {
    const config = node.config as { expression?: string } | undefined;
    const expression = config?.expression ?? '';

    if (!expression) {
      return context.lastResponse;
    }

    // Avalia a expressão com acesso ao contexto
    // Sintaxe esperada: expressões JS simples como:
    //   input.data.items[0]
    //   { filtered: input.data.filter(x => x.active) }
    //   (vars.count = (vars.count || 0) + 1, input)
    try {
      const fn = new Function(
        'input',
        'vars',
        'lastResponse',
        'ctx',
        `"use strict"; return (${expression})`
      );
      const result = fn(
        context.lastResponse,
        context.vars,
        context.lastResponse,
        context
      );
      return result;
    } catch (err) {
      this.logger.warn(`Transform expression failed: ${err}`);
      return context.lastResponse;
    }
  }

  /**
   * Email node - fake implementation (logs instead of sending)
   */
  private executeEmailNode(
    node: WorkflowNode,
    context: ExecutionContext
  ): unknown {
    const config = node.config as EmailNodeConfig | undefined;
    const to = this.interpolate(config?.to ?? '', context);
    const subject = this.interpolate(config?.subject ?? '', context);
    const body = this.interpolate(config?.body ?? '', context);

    this.logger.log(`[EMAIL NODE ${node.id}] Sending email (fake)`, {
      to,
      subject,
      bodyPreview: body.slice(0, 100),
    });

    // Retorna o email como se tivesse sido enviado
    return {
      sent: true,
      to,
      subject,
      body,
      sentAt: new Date().toISOString(),
    };
  }

  /**
   * Webhook node - para este MVP, apenas passa os dados adiante
   * Em produção, esperaria por um evento externo
   */
  private executeWebhookNode(
    node: WorkflowNode,
    context: ExecutionContext
  ): unknown {
    const config = node.config as WebhookNodeConfig | undefined;
    const path = config?.path ?? '/webhook';

    this.logger.log(`[WEBHOOK NODE ${node.id}] Webhook path: ${path}`);

    // No MVP, webhook apenas retorna informações sobre si
    // Em produção, seria um trigger que inicia o workflow
    return {
      webhookPath: path,
      nodeId: node.id,
      receivedAt: new Date().toISOString(),
      // Se tiver input inicial (ex: de um webhook real), passa adiante
      payload: context.input ?? context.lastResponse,
    };
  }

  /**
   * Substitui placeholders como {{vars.nome}} ou {{lastResponse.data.id}}
   */
  private interpolate(template: string, context: ExecutionContext): string {
    return template.replace(/\{\{(.+?)\}\}/g, (_, path: string) => {
      try {
        const fn = new Function(
          'vars',
          'lastResponse',
          'input',
          `"use strict"; return ${path.trim()}`
        );
        const value = fn(context.vars, context.lastResponse, context.input);
        return typeof value === 'object' ? JSON.stringify(value) : String(value ?? '');
      } catch {
        return '';
      }
    });
  }
}
