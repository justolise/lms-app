import { Module } from '@nestjs/common';
import { IdentityModule } from '../auth/identity/identity.module.js';
import { SessionModule } from '../auth/session/session.module.js';
import { TokenModule } from '../auth/token/token.module.js';
import { AccessTokenGuard } from '../common/guards/access-token.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { DatabaseModule } from '../database/database.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { InvitationsController } from './invitations.controller.js';
import { InvitationsService } from './invitations.service.js';

@Module({
  imports: [
    DatabaseModule,
    IdentityModule,
    TokenModule,
    SessionModule,
    NotificationsModule,
  ],
  controllers: [InvitationsController],
  providers: [InvitationsService, AccessTokenGuard, RolesGuard],
  exports: [InvitationsService],
})
export class InvitationsModule {}
