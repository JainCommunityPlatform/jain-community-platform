jest.mock('../auth/authentication.guard', () => ({ AuthenticationGuard: class {} }));
jest.mock('../authorization/authorization.guard', () => ({ AuthorizationGuard: class {} }));

import { WebsiteController } from './website.controller';

describe('WebsiteController', () => {
  const website = {
    getCurrent: jest.fn().mockResolvedValue({ tenantId: 't1' }),
    updateCurrent: jest.fn().mockResolvedValue({ tenantId: 't1', version: 2 }),
    resetCurrent: jest.fn().mockResolvedValue({ tenantId: 't1', version: 1 }),
  };
  const storage = {
    uploadTenantImage: jest.fn().mockResolvedValue({
      path: 'tenants/t1/website/a.jpg',
      url: 'https://example.test/a.jpg',
      contentType: 'image/jpeg',
      size: 10,
    }),
  };
  const audit = { record: jest.fn() };
  const tenantContext = {
    get: jest.fn().mockReturnValue({ id: 't1' }),
    run: jest.fn((_tenant, callback) => callback()),
  };
  const tenantService = { resolve: jest.fn() };
  const controller = () => new WebsiteController(
    website as never,
    storage as never,
    audit as never,
    tenantContext as never,
    tenantService as never,
  );

  beforeEach(() => {
    jest.clearAllMocks();
    tenantContext.get.mockReturnValue({ id: 't1' });
    tenantContext.run.mockImplementation((_tenant, callback) => callback());
    tenantService.resolve.mockReset();
    website.getCurrent.mockResolvedValue({ tenantId: 't1' });
    storage.uploadTenantImage.mockResolvedValue({
      path: 'tenants/t1/website/a.jpg',
      url: 'https://example.test/a.jpg',
      contentType: 'image/jpeg',
      size: 10,
    });
  });

  it('serves and updates the current tenant site', async () => {
    await expect(controller().getSite()).resolves.toEqual({ tenantId: 't1' });
    await expect(controller().updateSite({ hero: { title: 'Temple' } })).resolves.toMatchObject({ version: 2 });
    await expect(controller().resetSite()).resolves.toMatchObject({ version: 1 });
  });

  it('resolves public website config from a verified hostname on a shared API host', async () => {
    tenantService.resolve.mockResolvedValue({ id: 'tenant-b' });
    website.getCurrent.mockResolvedValueOnce({ tenantId: 'tenant-b' });

    await expect(controller().getSite('temple-b.example.test')).resolves.toEqual({ tenantId: 'tenant-b' });
    expect(tenantService.resolve).toHaveBeenCalledWith('temple-b.example.test');
    expect(tenantContext.run).toHaveBeenCalledWith({ id: 'tenant-b' }, expect.any(Function));
  });

  it('fails closed for an unknown hostname without reading website content', async () => {
    tenantService.resolve.mockResolvedValue(null);
    await expect(controller().getSite('unknown.example.test')).rejects.toThrow('Tenant not found');
    expect(website.getCurrent).not.toHaveBeenCalled();
  });

  it('uploads a tenant-scoped image and audits it', async () => {
    const result = await controller().upload({
      buffer: Buffer.from('image'),
      originalname: 'hero.jpg',
      mimetype: 'image/jpeg',
      size: 5,
    });

    expect(storage.uploadTenantImage).toHaveBeenCalledWith(expect.objectContaining({
      tenantId: 't1',
      filename: 'hero.jpg',
      contentType: 'image/jpeg',
    }));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
      action: 'WEBSITE_MEDIA_UPLOADED',
      entityId: 'tenants/t1/website/a.jpg',
    }));
    expect(result.url).toContain('a.jpg');
  });

  it('rejects media without tenant or file context', async () => {
    tenantContext.get.mockReturnValue(null);
    await expect(controller().upload(undefined)).rejects.toThrow('Tenant context is required');
  });

  it('rejects missing and empty files without touching storage or recording an audit', async () => {
    await expect(controller().upload(undefined)).rejects.toThrow('An image file is required');
    await expect(controller().upload({ buffer: Buffer.alloc(0), originalname: 'empty.jpg', mimetype: 'image/jpeg', size: 0 }))
      .rejects.toThrow('The uploaded image is empty');
    expect(storage.uploadTenantImage).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('does not emit a successful upload audit when storage fails', async () => {
    storage.uploadTenantImage.mockRejectedValueOnce(new Error('Storage unavailable'));
    await expect(controller().upload({ buffer: Buffer.from('image'), originalname: 'hero.jpg', mimetype: 'image/jpeg', size: 5 }))
      .rejects.toThrow('Storage unavailable');
    expect(storage.uploadTenantImage).toHaveBeenCalledTimes(1);
    expect(audit.record).not.toHaveBeenCalled();
  });

  it('uses the current tenant ID for storage and blocks writes without tenant context', async () => {
    tenantContext.get.mockReturnValue({ id: 'tenant-b' });
    await controller().upload({ buffer: Buffer.from('image'), originalname: 'gallery.png', mimetype: 'image/png', size: 5 });
    expect(storage.uploadTenantImage).toHaveBeenCalledWith(expect.objectContaining({ tenantId: 'tenant-b' }));

    jest.clearAllMocks();
    tenantContext.get.mockReturnValue(null);
    await expect(controller().upload({ buffer: Buffer.from('image'), originalname: 'gallery.png', mimetype: 'image/png', size: 5 }))
      .rejects.toThrow('Tenant context is required');
    expect(storage.uploadTenantImage).not.toHaveBeenCalled();
    expect(audit.record).not.toHaveBeenCalled();
  });
});
