import { PublicGivingController } from './public-giving.controller';

describe('PublicGivingController', () => {
  const giving = { listPublicCampaigns: jest.fn() };
  const tenantContext = { get: jest.fn().mockReturnValue({ id: 'tenant-a' }) };
  const tenantService = { resolve: jest.fn() };
  const controller = () => new PublicGivingController(
    giving as never,
    tenantContext as never,
    tenantService as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    tenantContext.get.mockReturnValue({ id: 'tenant-a' });
    tenantService.resolve.mockReset();
  });

  it('returns active campaign fields without internal creator identity', async () => {
    giving.listPublicCampaigns.mockResolvedValue([{
      id: 'campaign-a', tenantId: 'tenant-a', name: 'Temple Renovation',
      description: 'Renovation', targetAmountPaise: 100000, currency: 'INR',
      status: 'ACTIVE', createdBy: 'internal-user', createdAt: new Date('2026-10-01T00:00:00Z'),
    }]);
    await expect(controller().listCampaigns()).resolves.toEqual([{
      id: 'campaign-a', name: 'Temple Renovation', description: 'Renovation',
      targetAmountPaise: 100000, currency: 'INR', status: 'ACTIVE',
      createdAt: new Date('2026-10-01T00:00:00Z'),
    }]);
    expect(giving.listPublicCampaigns).toHaveBeenCalledWith('tenant-a');
  });

  it('resolves a public campaign request from the verified hostname, not a tenant ID header', async () => {
    tenantContext.get.mockReturnValue({ id: 'tenant-b' });
    tenantService.resolve.mockResolvedValue({ id: 'tenant-a' });
    giving.listPublicCampaigns.mockResolvedValue([]);

    await expect(controller().listCampaigns('badebabakharadi.com')).resolves.toEqual([]);
    expect(tenantService.resolve).toHaveBeenCalledWith('badebabakharadi.com');
    expect(giving.listPublicCampaigns).toHaveBeenCalledWith('tenant-a');
  });

  it('rejects an unknown public campaign hostname without reading campaigns', async () => {
    tenantService.resolve.mockResolvedValue(null);
    await expect(controller().listCampaigns('unknown.example.test')).rejects.toThrow('Tenant not found');
    expect(giving.listPublicCampaigns).not.toHaveBeenCalled();
  });

  it('requires resolved tenant context for the legacy no-hostname request', async () => {
    tenantContext.get.mockReturnValue(null);
    await expect(controller().listCampaigns()).rejects.toThrow('Tenant context is required');
  });
});
