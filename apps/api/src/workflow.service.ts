import { Injectable } from '@nestjs/common';

import type { Workflow } from '@flowstack/domain';

import { PrismaService } from './prisma.service';

export interface WorkflowDTO {
  id: string;
  name: string;
  definition: Workflow;
  createdAt: Date;
  updatedAt: Date;
}

@Injectable()
export class WorkflowService {
  constructor(private readonly prisma: PrismaService) {}

  async list(): Promise<WorkflowDTO[]> {
    const items = await this.prisma.workflow.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return items.map((item) => ({
      ...item,
      definition: item.definition as unknown as Workflow,
    }));
  }

  async get(id: string): Promise<WorkflowDTO | null> {
    const item = await this.prisma.workflow.findUnique({ where: { id } });
    if (!item) return null;

    return {
      ...item,
      definition: item.definition as unknown as Workflow,
    };
  }

  async create(input: { name: string; definition: Workflow }): Promise<WorkflowDTO> {
    const created = await this.prisma.workflow.create({
      data: {
        name: input.name,
        definition: input.definition as unknown as object,
      },
    });

    return {
      ...created,
      definition: created.definition as unknown as Workflow,
    };
  }

  async update(id: string, input: { name?: string; definition?: Workflow }): Promise<WorkflowDTO | null> {
    const existing = await this.prisma.workflow.findUnique({ where: { id } });
    if (!existing) return null;

    const updated = await this.prisma.workflow.update({
      where: { id },
      data: {
        name: input.name ?? existing.name,
        definition: (input.definition ?? (existing.definition as unknown as Workflow)) as unknown as object,
      },
    });

    return {
      ...updated,
      definition: updated.definition as unknown as Workflow,
    };
  }
}


