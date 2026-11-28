import { ConfigService } from '@nestjs/config';
import { deleteApp, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

import { FirestoreService } from '../database/firestore.service';
import { FirestoreTenantResolver } from '../tenant/firestore-tenant.resolver';
import { PlatformService } from './platform.service';

describe('PlatformService tenant onboarding against the Firestore emulator', () => {
  let firestore: FirestoreService;
  let platform: PlatformService;
  let resolver: FirestoreTenantResolver;
  const audit = { record: jest.fn().mockResolvedValue(undefined) };

  beforeAll(() => {
    if (!process.env.FIRESTORE_EMULATOR_HOST) {
      throw new Error('FIRESTORE_EMULATOR_HOST must point to the local Firestore emulator');
    }
    process.env.NODE_ENV = 'test';
    const config = new ConfigService({
      firebase: { projectId: 'demo-jcp', databaseId: '(default)' },
      platform: { tenantBaseDomain: 'jcp.example' },
    });
    firestore = new FirestoreService(config);
    platform = new PlatformService(firestore, audit as never, config);
    resolver = new FirestoreTenantResolver(firestore);
  });

  afterAll(async () => {
    const app = getApps().find((candidate) => candidate.name === '[DEFAULT]');
    if (app) await deleteApp(app);
  });

  it('onboards two independent tenants with reusable website configuration and hostname isolation', async () => {
    const suffix = 'onboarding-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    let tenantA: Awaited<ReturnType<PlatformService['createTenant']>> | undefined;
    let tenantB: Awaited<ReturnType<PlatformService['createTenant']>> | undefined;

    try {
      tenantA = await platform.createTenant({
        name: 'Temple A',
        slug: 'temple-a-' + suffix,
        city: 'Pune',
      }, 'platform-admin-test');

      tenantB = await platform.createTenant({
        name: 'Temple B',
        slug: 'temple-b-' + suffix,
        city: 'Mumbai',
      }, 'platform-admin-test');

      expect(tenantA).toMatchObject({
        hostname: 'temple-a-' + suffix + '.jcp.example',
        adminStatus: 'none',
        websiteReady: true,
        domainVerification: null,
      });
      expect(tenantB).toMatchObject({
        hostname: 'temple-b-' + suffix + '.jcp.example',
        adminStatus: 'none',
        websiteReady: true,
        domainVerification: null,
      });
      expect(tenantA.id).not.toBe(tenantB.id);

      const [configA, configB] = await Promise.all([
        firestore.getWebsiteConfig(tenantA.id),
        firestore.getWebsiteConfig(tenantB.id),
      ]);
      expect(configA).toMatchObject({
        tenantId: tenantA.id,
        hero: { title: 'Temple A' },
      });
      expect(configB).toMatchObject({
        tenantId: tenantB.id,
        hero: { title: 'Temple B' },
      });

      await expect(resolver.resolve(tenantA.hostname)).resolves.toEqual({
        id: tenantA.id,
        name: 'Temple A',
        hostname: tenantA.hostname,
      });
      await expect(resolver.resolve(tenantB.hostname)).resolves.toEqual({
        id: tenantB.id,
        name: 'Temple B',
        hostname: tenantB.hostname,
      });

      // A mapped hostname remains authoritative even if a caller supplies
      // the other tenant's ID as an explicit selector.
      await expect(resolver.resolve(tenantA.hostname, tenantB.id)).resolves.toEqual({
        id: tenantA.id,
        name: 'Temple A',
        hostname: tenantA.hostname,
      });
      await expect(resolver.resolve(tenantB.hostname, tenantA.id)).resolves.toEqual({
        id: tenantB.id,
        name: 'Temple B',
        hostname: tenantB.hostname,
      });

      if (!configA) throw new Error('Tenant A website config was not created');
      await firestore.setWebsiteConfig(tenantA.id, {
        ...configA,
        hero: { ...configA.hero, title: 'Temple A updated' },
      });

      await expect(firestore.getWebsiteConfig(tenantA.id)).resolves.toMatchObject({
        tenantId: tenantA.id,
        hero: { title: 'Temple A updated' },
      });
      await expect(firestore.getWebsiteConfig(tenantB.id)).resolves.toMatchObject({
        tenantId: tenantB.id,
        hero: { title: 'Temple B' },
      });

      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
        action: 'TENANT_CREATED',
        entity: 'Tenant',
        entityId: tenantA.id,
      }));
      expect(audit.record).toHaveBeenCalledWith(expect.objectContaining({
        action: 'TENANT_CREATED',
        entity: 'Tenant',
        entityId: tenantB.id,
      }));
    } finally {
      const db = getFirestore();
      for (const tenant of [tenantA, tenantB]) {
        if (!tenant) continue;
        await Promise.all([
          db.collection('tenantSiteConfigs').doc(tenant.id).delete(),
          db.collection('tenantDomains').doc(tenant.hostname).delete(),
          db.collection('tenants').doc(tenant.id).delete(),
        ]);
      }
    }
  }, 30000);
});
