import { Module } from '@nestjs/common';

import { PrismaService } from './prisma.service';
import { WorkflowController } from './workflow.controller';
import { WorkflowService } from './workflow.service';
import { RunController } from './run.controller';
import { RunnerService } from './runner.service';

@Module({
  imports: [],
  controllers: [WorkflowController, RunController],
  providers: [PrismaService, WorkflowService, RunnerService],
})
export class AppModule {}


