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
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator.js';
import { AccessTokenGuard } from '../common/guards/access-token.guard.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import type { AuthenticatedRequest } from '../common/interfaces/authenticated-request.interface.js';
import {
  AcceptInvitationDto,
  CreateInvitationDto,
  ValidateInvitationQueryDto,
} from './dto/invitations.dto.js';
import { InvitationsService } from './invitations.service.js';

@Controller(['invitations', 'api/invitations'])
export class InvitationsController {
  constructor(private readonly invitationsService: InvitationsService) {}

  @Get('validate')
  async validateInvitation(@Query() query: ValidateInvitationQueryDto) {
    return this.invitationsService.validateInvitation(
      query.tenant,
      query.token,
    );
  }

  @Post('accept')
  @HttpCode(HttpStatus.OK)
  async acceptInvitation(@Body() dto: AcceptInvitationDto) {
    return this.invitationsService.acceptInvitation({
      tenantId: dto.tenantId,
      token: dto.token,
      password: dto.password,
      phone: dto.phone,
    });
  }

  @Post()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN', 'LIBRARIAN')
  @HttpCode(HttpStatus.CREATED)
  async createInvitation(
    @Body() dto: CreateInvitationDto,
    @Req() request: AuthenticatedRequest,
  ) {
    const { tenantId, userId, role } = request.user;
    this.invitationsService.assertStaffCanInvite(role, dto.role);
    return this.invitationsService.createInvitation({
      tenantId,
      email: dto.email,
      fullName: dto.fullName,
      role: dto.role,
      invitedByUserId: userId,
    });
  }

  @Get()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN', 'LIBRARIAN')
  async listInvitations(@Req() request: AuthenticatedRequest) {
    return this.invitationsService.listInvitations(request.user.tenantId);
  }

  @Delete(':id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN', 'LIBRARIAN')
  @HttpCode(HttpStatus.OK)
  async revokeInvitation(
    @Param('id', ParseUUIDPipe) id: string,
    @Req() request: AuthenticatedRequest,
  ) {
    return this.invitationsService.revokeInvitation(
      request.user.tenantId,
      id,
      request.user.userId,
    );
  }
}
