import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Body,
  UseGuards,
} from '@nestjs/common';
import { PlatformAuthGuard } from '../guards/platform-auth.guard.js';
import { CurrentPlatformUser } from '../decorators/current-platform-user.decorator.js';
import type { PlatformAccessTokenPayload } from '../auth/dto/platform-auth.dto.js';
import { PlatformTenantDomainsService } from './platform-tenant-domains.service.js';
import { UpdateLibraryDomainStatusDto } from './dto/platform-tenant-domains.dto.js';
import { RegisterLibraryDomainDto } from './dto/register-library-domain.dto.js';

@Controller(['platform/tenants/:tenantId/domains', 'api/platform/tenants/:tenantId/domains'])
@UseGuards(PlatformAuthGuard)
export class PlatformTenantDomainsController {
  constructor(private readonly domainsService: PlatformTenantDomainsService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  register(
    @Param('tenantId') tenantId: string,
    @Body() dto: RegisterLibraryDomainDto,
    @CurrentPlatformUser() user: PlatformAccessTokenPayload,
  ) {
    return this.domainsService.register(tenantId, user.platformUserId, dto?.hostname);
  }

  @Get()
  list(@Param('tenantId') tenantId: string) {
    return this.domainsService.list(tenantId);
  }

  @Patch(':domainId/status')
  updateStatus(
    @Param('tenantId') tenantId: string,
    @Param('domainId') domainId: string,
    @Body() dto: UpdateLibraryDomainStatusDto,
    @CurrentPlatformUser() user: PlatformAccessTokenPayload,
  ) {
    return this.domainsService.updateStatus(
      tenantId,
      domainId,
      dto.status,
      user.platformUserId,
    );
  }
}
