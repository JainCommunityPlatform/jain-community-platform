import { BadRequestException, Controller, Get, NotFoundException, Query } from '@nestjs/common';

import { TenantContextStore } from '../tenant/tenant-context.store';
import { TenantService } from '../tenant/tenant.service';
import { GivingService } from './giving.service';

@Controller('giving/campaigns')
export class PublicGivingController {
  constructor(
    private readonly giving: GivingService,
    private readonly tenantContext: TenantContextStore,
    private readonly tenantService: TenantService,
  ) {}

  @Get()
  async listCampaigns(@Query('hostname') hostname?: string) {
    const requestedHostname = hostname?.trim();
    const tenant = requestedHostname
      ? await this.tenantService.resolve(requestedHostname)
      : this.tenantContext.get();
    if (!tenant && requestedHostname) throw new NotFoundException('Tenant not found');
    if (!tenant) throw new BadRequestException('Tenant context is required');
    const campaigns = await this.giving.listPublicCampaigns(tenant.id);
    return campaigns.map((campaign) => ({
      id: campaign.id,
      name: campaign.name,
      description: campaign.description,
      targetAmountPaise: campaign.targetAmountPaise,
      currency: campaign.currency,
      status: campaign.status,
      createdAt: campaign.createdAt,
    }));
  }
}
