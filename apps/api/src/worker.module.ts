import { Module } from '@nestjs/common';
import { DatabaseModule } from './database/database.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { RedisModule } from './redis/redis.module.js';

@Module({
  imports: [DatabaseModule, RedisModule, NotificationsModule],
})
export class WorkerModule {}
