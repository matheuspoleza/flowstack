import { Body, Controller, Get, NotFoundException, Param, Post, Put } from '@nestjs/common';

import type { Workflow } from '@flowstack/domain';

import { WorkflowService } from './workflow.service';

@Controller('workflows')
export class WorkflowController {
  constructor(private readonly workflows: WorkflowService) {}

  @Get()
  async list() {
    const items = await this.workflows.list();

    return items.map(({ id, name, createdAt, updatedAt }) => ({
      id,
      name,
      createdAt,
      updatedAt,
    }));
  }

  @Get(':id')
  async get(@Param('id') id: string) {
    const item = await this.workflows.get(id);
    if (!item) {
      throw new NotFoundException('Workflow not found');
    }

    return item;
  }

  @Post()
  async create(@Body() body: { name: string; definition: Workflow }) {
    return this.workflows.create(body);
  }

  @Put(':id')
  async update(@Param('id') id: string, @Body() body: { name?: string; definition?: Workflow }) {
    const item = await this.workflows.update(id, body);
    if (!item) {
      throw new NotFoundException('Workflow not found');
    }

    return item;
  }
}


