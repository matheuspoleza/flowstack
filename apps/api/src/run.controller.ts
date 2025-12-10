import { Controller, Post, Param, Body, Get, NotFoundException } from '@nestjs/common';
import type { Workflow, RunResult } from '@flowstack/domain';
import { RunnerService } from './runner.service';
import { WorkflowService } from './workflow.service';

interface RunRecord {
  id: string;
  workflowId: string;
  result: RunResult;
  createdAt: Date;
}

@Controller('runs')
export class RunController {
  // In-memory store para runs (depois vai pro banco/Redis)
  private runs: Map<string, RunRecord> = new Map();

  constructor(
    private readonly runnerService: RunnerService,
    private readonly workflowService: WorkflowService,
  ) {}

  @Post('workflow/:workflowId')
  async runWorkflow(@Param('workflowId') workflowId: string): Promise<RunResult> {
    const workflow = await this.workflowService.getById(workflowId);
    if (!workflow) {
      throw new NotFoundException(`Workflow ${workflowId} not found`);
    }

    const result = await this.runnerService.executeWorkflow(workflow.definition as Workflow);

    // Salva o resultado
    this.runs.set(result.runId, {
      id: result.runId,
      workflowId,
      result,
      createdAt: new Date(),
    });

    return result;
  }

  @Post('execute')
  async executeInline(@Body() body: { workflow: Workflow }): Promise<RunResult> {
    return this.runnerService.executeWorkflow(body.workflow);
  }

  @Get(':runId')
  async getRun(@Param('runId') runId: string): Promise<RunRecord> {
    const run = this.runs.get(runId);
    if (!run) {
      throw new NotFoundException(`Run ${runId} not found`);
    }
    return run;
  }

  @Get('workflow/:workflowId')
  async getRunsForWorkflow(@Param('workflowId') workflowId: string): Promise<RunRecord[]> {
    return Array.from(this.runs.values())
      .filter((r) => r.workflowId === workflowId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }
}

