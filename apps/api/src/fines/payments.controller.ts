import {
  Body,
  Controller,
  ForbiddenException,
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
  InitiateMpesaStkDto,
  RecordManualPaymentDto,
} from './dto/payments.dto.js';
import type { MpesaStkCallbackPayload } from './interfaces/payments.interfaces.js';
import { PaymentsService } from './payments.service.js';

@Controller(['fines/payments', 'api/fines/payments'])
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('manual')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN', 'LIBRARIAN')
  @HttpCode(HttpStatus.CREATED)
  async recordManualPayment(
    @Body() dto: RecordManualPaymentDto,
    @Req() req: AuthenticatedRequest,
  ) {
    return this.paymentsService.recordManualPayment(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }

  @Post('mpesa/stk-push')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN', 'LIBRARIAN', 'MEMBER', 'TEACHER', 'PARENT')
  @HttpCode(HttpStatus.CREATED)
  async initiateMpesaStkPush(
    @Body() dto: InitiateMpesaStkDto,
    @Req() req: AuthenticatedRequest,
  ) {
    const isStaff = req.user.role === 'ADMIN' || req.user.role === 'LIBRARIAN';
    if (!isStaff && dto.userId !== req.user.userId) {
      throw new ForbiddenException(
        'Members may only initiate M-Pesa payments for their own account',
      );
    }
    return this.paymentsService.initiateMpesaStkPush(
      req.user.tenantId,
      req.user.userId,
      dto,
    );
  }

  @Post('mpesa/callback/:tenantId')
  @HttpCode(HttpStatus.OK)
  async handleMpesaCallback(
    @Param('tenantId', ParseUUIDPipe) tenantId: string,
    @Query('token') callbackToken: string | undefined,
    @Body() body: MpesaStkCallbackPayload,
  ) {
    this.paymentsService.verifyCallbackToken(callbackToken);
    return this.paymentsService.handleMpesaCallback(tenantId, body);
  }

  @Get()
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('ADMIN', 'LIBRARIAN', 'MEMBER', 'TEACHER', 'PARENT')
  async listPayments(
    @Req() req: AuthenticatedRequest,
    @Query('userId') userId?: string,
  ) {
    const isStaff = req.user.role === 'ADMIN' || req.user.role === 'LIBRARIAN';
    return this.paymentsService.listPayments(
      req.user.tenantId,
      isStaff ? userId : req.user.userId,
    );
  }
}
