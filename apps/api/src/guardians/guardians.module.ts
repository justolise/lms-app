import { Module } from '@nestjs/common';
import { SessionModule } from '../auth/session/session.module.js';
import { TokenModule } from '../auth/token/token.module.js';
import { AccessTokenGuard } from '../common/guards/access-token.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { DatabaseModule } from '../database/database.module.js';
import { GuardiansController } from './guardians.controller.js';
import { GuardiansService } from './guardians.service.js';

@Module({
  imports: [DatabaseModule, TokenModule, SessionModule],
  controllers: [GuardiansController],
  providers: [GuardiansService, AccessTokenGuard, RolesGuard],
  exports: [GuardiansService],
})
export class GuardiansModule {}
