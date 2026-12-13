import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AccessTokenGuard } from '../common/guards/access-token.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface.js';
import { LinkGuardianDto } from './dto/guardians.dto.js';
import { GuardiansService } from './guardians.service.js';

@Controller(['guardians', 'api/guardians'])
@UseGuards(AccessTokenGuard, RolesGuard)
export class GuardiansController {
  constructor(private readonly guardiansService: GuardiansService) {}

  @Post('links')
  @Roles('ADMIN', 'LIBRARIAN')
  @HttpCode(HttpStatus.CREATED)
  async linkGuardian(
    @Body() dto: LinkGuardianDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.guardiansService.linkGuardian(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }

  @Delete('links/:relationshipId')
  @Roles('ADMIN', 'LIBRARIAN')
  @HttpCode(HttpStatus.OK)
  async revokeGuardianLink(
    @Param('relationshipId', ParseUUIDPipe) relationshipId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.guardiansService.revokeGuardianLink(
      req.user.tenantId,
      req.user.userId,
      relationshipId,
    );
  }

  @Get('my-minors')
  @Roles('PARENT')
  async listMyMinors(@Req() req: AuthenticatedRequest) {
    return this.guardiansService.listMyMinors(
      req.user.tenantId,
      req.user.userId,
    );
  }

  @Get('my-minors/:minorUserId/loans')
  @Roles('PARENT')
  async getMinorBorrowingHistory(
    @Param('minorUserId', ParseUUIDPipe) minorUserId: string,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.guardiansService.getMinorBorrowingHistory(
      req.user.tenantId,
      req.user.userId,
      minorUserId,
    );
  }
}
