import { WebsiteService } from './website.service';
import { defaultWebsiteConfig } from './website.types';

describe('WebsiteService', () => {
  const firestore = {
    getWebsiteConfig: jest.fn(),
    setWebsiteConfig: jest.fn(),
  };
  const tenantContext = { get: jest.fn() };
  const audit = { record: jest.fn() };

  beforeEach(() => {
    jest.clearAllMocks();
    tenantContext.get.mockReturnValue({
      id: 'tenant-1',
      name: 'Temple One',
      hostname: 'temple.example.com',
    });
  });

  it('returns the tenant-scoped default configuration when no site exists', async () => {
    firestore.getWebsiteConfig.mockResolvedValue(null);
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.getCurrent()).resolves.toMatchObject({
      tenantId: 'tenant-1',
      hero: { title: 'Temple One' },
      about: { title: 'मंदिर परिचय' },
      quickInfo: [],
      seva: { items: [] },
      team: { enabled: false, items: [] },
      contact: {},
    });
    expect(firestore.getWebsiteConfig).toHaveBeenCalledWith('tenant-1');
  });

  it('adds the disabled public team default to legacy tenant website documents', async () => {
    const legacy = defaultWebsiteConfig('tenant-1', 'Temple One');
    delete (legacy as unknown as { team?: unknown }).team;
    firestore.getWebsiteConfig.mockResolvedValue(legacy);
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.getCurrent()).resolves.toMatchObject({
      tenantId: 'tenant-1',
      team: { enabled: false, title: 'मंदिर की टीम', items: [] },
    });
  });

  it('does not publish assumed timings, seva opportunities, or contact details by default', () => {
    const config = defaultWebsiteConfig('tenant-1', 'Temple One');

    expect(config.about.title).toBe('मंदिर परिचय');
    expect(config.hero.ctaTarget).toBe('#about');
    expect(config.header.navItems.some((item) => item.target === '#darshan')).toBe(false);
    expect(config.header.navItems.some((item) => item.target === '#temple' || item.target === '#gallery')).toBe(false);
    expect(config.header.navItems.some((item) => item.target === '/gallery')).toBe(true);
    expect(config.about.ctaTarget).toBe('#about');
    expect(config.quickInfo).toEqual([]);
    expect(config.seva.items).toEqual([]);
    expect(config.team).toEqual({ enabled: false, title: 'मंदिर की टीम', items: [] });
    expect(config.contact).toEqual({});
  });

  it('updates only the resolved tenant configuration and audits the change', async () => {
    firestore.getWebsiteConfig.mockResolvedValue(defaultWebsiteConfig('tenant-1', 'Temple One'));
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    const result = await service.updateCurrent({
      hero: { title: 'Updated Temple' },
      _versionNote: 'homepage copy',
    });

    expect(result.hero.title).toBe('Updated Temple');
    expect(firestore.setWebsiteConfig).toHaveBeenCalledWith('tenant-1', result);
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
      action: 'WEBSITE_CONFIG_UPDATED',
      entityId: 'tenant-1',
    }));
  });

  it('rejects updates without tenant context', async () => {
    tenantContext.get.mockReturnValue(null);
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.getCurrent()).rejects.toThrow('Tenant context not found');
  });

  it('resets the current tenant configuration and audits the reset', async () => {
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.resetCurrent()).resolves.toMatchObject({
      tenantId: 'tenant-1',
      hero: { title: 'Temple One' },
    });
    expect(firestore.setWebsiteConfig).toHaveBeenCalledWith('tenant-1', expect.any(Object));
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
      action: 'WEBSITE_CONFIG_RESET',
      entityId: 'tenant-1',
    }));
  });

  it('enforces website content limits', async () => {
    firestore.getWebsiteConfig.mockResolvedValue(defaultWebsiteConfig('tenant-1', 'Temple One'));
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.updateCurrent({
      gallery: {
        items: Array.from({ length: 31 }, (_, index) => ({
          id: String(index),
          imageUrl: 'https://example.test/image.jpg',
        })),
      },
    })).rejects.toThrow('at most 30 gallery images');

    await expect(service.updateCurrent({
      templeDirectory: { limit: 13 },
    })).rejects.toThrow('between 1 and 12');

    await expect(service.updateCurrent({
      quickInfo: Array.from({ length: 9 }, () => ({ type: 'today', title: 'x', value: 'x' })),
    })).rejects.toThrow('at most 8 quick information cards');

    await expect(service.updateCurrent({
      events: { items: Array.from({ length: 21 }, (_, index) => ({ id: String(index), title: 'x' })) },
    })).rejects.toThrow('at most 20 event cards');

    await expect(service.updateCurrent({
      seva: { items: Array.from({ length: 13 }, (_, index) => ({ id: String(index), icon: 'favorite', label: 'x' })) },
    })).rejects.toThrow('at most 12 seva actions');

    await expect(service.updateCurrent({
      team: {
        items: Array.from({ length: 21 }, (_, index) => ({
          id: `member-${index}`, name: 'Member', role: 'Trustee',
        })),
      },
    })).rejects.toThrow('at most 20 public team members');

    await expect(service.updateCurrent({
      team: { items: [{ id: 'member-1', name: 'Member', role: '' }] },
    })).rejects.toThrow('requires a role');

    await expect(service.updateCurrent({
      team: { items: [{
        id: 'member-1', name: 'Member', role: 'Trustee',
        imageUrl: 'https://user:password@images.example.test/member.jpg',
        imageAlt: 'Portrait',
      }] },
    })).rejects.toThrow('safe HTTPS URLs');

    await expect(service.updateCurrent({
      team: { items: [{
        id: 'member-1', name: 'Member', role: 'Trustee',
        imageUrl: 'https://images.example.test/member.jpg',
      }] },
    })).rejects.toThrow('require descriptive alternative text');

    await expect(service.updateCurrent({
      team: {
        enabled: true,
        items: [{
          id: 'member-1',
          name: 'Approved trustee',
          role: 'Temple trustee',
          imageUrl: 'https://images.example.test/member.jpg',
          imageAlt: 'Portrait of approved trustee',
        }],
      },
    })).resolves.toMatchObject({
      team: {
        enabled: true,
        items: [{ id: 'member-1', name: 'Approved trustee' }],
      },
    });

    await expect(service.updateCurrent({
      team: { items: [
        { id: 'duplicate', name: 'First', role: 'Trustee' },
        { id: 'duplicate', name: 'Second', role: 'Coordinator' },
      ] },
    })).rejects.toThrow('IDs must be unique');

    await expect(service.updateCurrent({
      team: { items: [{
        id: 'member-1', name: 'Member', role: 'Trustee', email: 'private@example.test',
      }] },
    })).rejects.toThrow('only approved profile fields');

    await expect(service.updateCurrent({
      hero: { title: '   ' },
    })).rejects.toThrow('Website hero title is required');
  });

  it('preserves unrelated published fields and increments the version on a partial update', async () => {
    const current = defaultWebsiteConfig('tenant-1', 'Temple One');
    current.gallery.items = [{ id: 'existing-gallery-item', imageUrl: 'https://example.test/existing.jpg' }];
    current.team.items = [{ id: 'member-1', name: 'Trustee', role: 'Temple trustee' }];
    firestore.getWebsiteConfig.mockResolvedValue(current);
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    const result = await service.updateCurrent({ hero: { title: 'New hero title' } });

    expect(result.hero.title).toBe('New hero title');
    expect(result.gallery.items).toEqual(current.gallery.items);
    expect(result.team.items).toEqual(current.team.items);
    expect(result.version).toBe(current.version + 1);
    expect(firestore.setWebsiteConfig).toHaveBeenCalledWith('tenant-1', result);
    expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
      action: 'WEBSITE_CONFIG_UPDATED',
      entityId: 'tenant-1',
      metadata: expect.objectContaining({ version: result.version }),
    }));
  });

  it('does not record a successful website update when persistence fails', async () => {
    firestore.getWebsiteConfig.mockResolvedValue(defaultWebsiteConfig('tenant-1', 'Temple One'));
    firestore.setWebsiteConfig.mockRejectedValueOnce(new Error('Firestore write failed'));
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.updateCurrent({ hero: { title: 'Unpersisted title' } }))
      .rejects.toThrow('Firestore write failed');

    expect(audit.record).not.toHaveBeenCalled();
  });


  it('merges optional localized content by locale and stable item ID without replacing base content', async () => {
    const current = defaultWebsiteConfig('tenant-1', 'Temple One');
    current.localizedContent = {
      en: {
        hero: { title: 'Temple One in English' },
        events: { items: { 'event-1': { title: 'Annual event' } } },
        gallery: { items: { 'gallery-1': { title: 'Main shrine', alt: 'Shrine view' } } },
        seva: { items: { 'seva-1': { label: 'Food seva', subtitle: 'Daily service' } } },
        team: { items: { 'member-1': { name: 'Temple trustee', role: 'Trustee' } } },
      },
    };
    firestore.getWebsiteConfig.mockResolvedValue(current);
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    const result = await service.updateCurrent({
      localizedContent: {
        en: {
          hero: { description: 'English introduction' },
          events: { items: { 'event-1': { dateLabel: '15 December' } } },
          gallery: { items: { 'gallery-1': { alt: 'मुख्य मंदिर' } } },
          seva: { items: { 'seva-1': { subtitle: 'नियमित सेवा' } } },
          team: { items: { 'member-1': { role: 'मंदिर न्यासी' } } },
        },
        mr: { hero: { title: 'मराठी मंदिर' } },
      },
    });

    expect(result.hero.title).toBe('Temple One');
    expect(result.localizedContent?.en?.hero).toEqual({
      title: 'Temple One in English',
      description: 'English introduction',
    });
    expect(result.localizedContent?.en?.events?.items?.['event-1']).toEqual({
      title: 'Annual event',
      dateLabel: '15 December',
    });
    expect(result.localizedContent?.en?.gallery?.items?.['gallery-1']).toEqual({
      title: 'Main shrine',
      alt: 'मुख्य मंदिर',
    });
    expect(result.localizedContent?.en?.seva?.items?.['seva-1']).toEqual({
      label: 'Food seva',
      subtitle: 'नियमित सेवा',
    });
    expect(result.localizedContent?.en?.team?.items?.['member-1']).toEqual({
      name: 'Temple trustee',
      role: 'मंदिर न्यासी',
    });
    expect(result.localizedContent?.mr?.hero?.title).toBe('मराठी मंदिर');
    expect(result.localizedContent?.mr).toStrictEqual({ hero: { title: 'मराठी मंदिर' } });
  });

  it('omits localizedContent from unlocalized Firestore updates', async () => {
    firestore.getWebsiteConfig.mockResolvedValue(defaultWebsiteConfig('tenant-1', 'Temple One'));
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    const result = await service.updateCurrent({ hero: { title: 'Updated without translations' } });

    expect(Object.prototype.hasOwnProperty.call(result, 'localizedContent')).toBe(false);
    expect(firestore.setWebsiteConfig).toHaveBeenCalledWith(
      'tenant-1',
      expect.not.objectContaining({ localizedContent: undefined }),
    );
  });

  it('rejects unsupported locale keys and oversized localized event override maps', async () => {
    firestore.getWebsiteConfig.mockResolvedValue(defaultWebsiteConfig('tenant-1', 'Temple One'));
    const service = new WebsiteService(firestore as never, tenantContext as never, audit as never);

    await expect(service.updateCurrent({
      localizedContent: { es: { hero: { title: 'Templo' } } } as never,
    })).rejects.toThrow('Unsupported website locale: es');

    await expect(service.updateCurrent({
      localizedContent: { en: { events: { items: [{ title: 'Invalid array shape' }] } } } as never,
    })).rejects.toThrow('Localized website events items for en must be an object');

    const eventOverrides = Object.fromEntries(
      Array.from({ length: 21 }, (_, index) => [`event-${index}`, { title: 'Localized event' }]),
    );
    await expect(service.updateCurrent({
      localizedContent: { en: { events: { items: eventOverrides } } },
    })).rejects.toThrow('at most 20 event overrides');

    await expect(service.updateCurrent({
      localizedContent: { en: { team: { items: [] } } } as never,
    })).rejects.toThrow('Localized website team items for en must be an object');

    const teamOverrides = Object.fromEntries(
      Array.from({ length: 21 }, (_, index) => [`member-${index}`, { name: 'Member' }]),
    );
    await expect(service.updateCurrent({
      localizedContent: { en: { team: { items: teamOverrides } } },
    })).rejects.toThrow('at most 20 team overrides');

    await expect(service.updateCurrent({
      localizedContent: {
        en: { team: { items: { 'member-1': { email: 'private@example.test' } } } },
      } as never,
    })).rejects.toThrow('only approved profile fields');

    await expect(service.updateCurrent({
      localizedContent: { en: { team: { email: 'private@example.test' } } } as never,
    })).rejects.toThrow('only title and items');
  });

});
