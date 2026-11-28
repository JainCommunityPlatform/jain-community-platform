import {
  BadRequestException,
  Body,
  Controller,
  Get,
  NotFoundException,
  Post,
  Query,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';

import { AuthenticationGuard } from '../auth/authentication.guard';
import { AuthenticationContextInterceptor } from '../auth/authentication-context.interceptor';
import { AuthorizationGuard } from '../authorization/authorization.guard';
import { MembershipContextInterceptor } from '../authorization/membership-context.interceptor';
import { RequirePermission } from '../authorization/require-permission.decorator';
import { AuditService } from '../audit/audit.service';
import { TenantContextStore } from '../tenant/tenant-context.store';
import { TenantService } from '../tenant/tenant.service';
import { UpdateWebsiteConfigDto } from './dto/update-website-config.dto';
import { FirebaseStorageService } from './firebase-storage.service';
import { WebsiteService } from './website.service';

@Controller('website')
export class WebsiteController {
  constructor(
    private readonly website: WebsiteService,
    private readonly storage: FirebaseStorageService,
    private readonly audit: AuditService,
    private readonly tenantContext: TenantContextStore,
    private readonly tenantService: TenantService,
  ) {}

  @Get('site')
  async getSite(@Query('hostname') hostname?: string) {
    const requestedHostname = hostname?.trim();
    if (!requestedHostname) return this.website.getCurrent();

    const tenant = await this.tenantService.resolve(requestedHostname);
    if (!tenant) throw new NotFoundException('Tenant not found');
    return this.tenantContext.run(tenant, () => this.website.getCurrent());
  }

  @Put('site')
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @UseInterceptors(AuthenticationContextInterceptor, MembershipContextInterceptor)
  @RequirePermission('content.manage')
  async updateSite(@Body() dto: UpdateWebsiteConfigDto) {
    return this.website.updateCurrent(dto);
  }

  @Post('site/reset')
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @UseInterceptors(AuthenticationContextInterceptor, MembershipContextInterceptor)
  @RequirePermission('content.manage')
  async resetSite() {
    return this.website.resetCurrent();
  }

  @Post('media')
  @UseGuards(AuthenticationGuard, AuthorizationGuard)
  @RequirePermission('content.manage')
  @UseInterceptors(
    AuthenticationContextInterceptor,
    MembershipContextInterceptor,
    FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }),
  )
  async upload(@UploadedFile() file?: {
    buffer: Buffer;
    originalname: string;
    mimetype: string;
    size: number;
  }) {
    const tenant = this.tenantContext.get();
    if (!tenant) throw new BadRequestException('Tenant context is required');
    if (!file) throw new BadRequestException('An image file is required');
    if (file.buffer.length === 0) throw new BadRequestException('The uploaded image is empty');

    const uploaded = await this.storage.uploadTenantImage({
      tenantId: tenant.id,
      filename: file.originalname,
      contentType: file.mimetype,
      buffer: file.buffer,
    });

    await this.audit.record({
      action: 'WEBSITE_MEDIA_UPLOADED',
      entity: 'WebsiteMedia',
      entityId: uploaded.path,
      metadata: {
        contentType: uploaded.contentType,
        size: uploaded.size,
      },
    });

    return uploaded;
  }
}
