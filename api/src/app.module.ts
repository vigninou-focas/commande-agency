import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health/health.controller.js';
import { SchedulingModule } from './scheduling/scheduling.module.js';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), SchedulingModule],
  controllers: [HealthController],
})
export class AppModule {}
