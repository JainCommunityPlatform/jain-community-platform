import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';

import { AuditService } from '../audit/audit.service';
import { FirestoreService } from '../database/firestore.service';
import { TenantContextStore } from '../tenant/tenant-context.store';
import { UpdateWebsiteConfigDto } from './dto/update-website-config.dto';
import {
  defaultWebsiteConfig,
  WebsiteLocale,
  WebsiteLocalizedContent,
  WebsiteLocalizedContentMap,
  WebsiteSiteConfig,
} from './website.types';

@Injectable()
export class WebsiteService {
  constructor(
    private readonly firestore: FirestoreService,
    private readonly tenantContext: TenantContextStore,
    private readonly audit: AuditService,
  ) {}

  async getCurrent(): Promise<WebsiteSiteConfig> {
    const tenant = this.requireTenant();
    const stored = await this.firestore.getWebsiteConfig(tenant.id);
    return stored ?? defaultWebsiteConfig(tenant.id, tenant.name);
  }

  async updateCurrent(dto: UpdateWebsiteConfigDto): Promise<WebsiteSiteConfig> {
    const tenant = this.requireTenant();
    const current = await this.getCurrent();
    validateLocalizedContent(dto.localizedContent);
    const next = mergeConfig(current, dto);

    validateWebsiteConfig(next);

    await this.firestore.setWebsiteConfig(tenant.id, next);

    await this.audit.record({
      action: 'WEBSITE_CONFIG_UPDATED',
      entity: 'WebsiteSiteConfig',
      entityId: tenant.id,
      metadata: {
        version: next.version,
        versionNote: dto._versionNote ?? null,
      },
    });

    return next;
  }

  async resetCurrent(): Promise<WebsiteSiteConfig> {
    const tenant = this.requireTenant();
    const next = defaultWebsiteConfig(tenant.id, tenant.name);
    await this.firestore.setWebsiteConfig(tenant.id, next);
    await this.audit.record({
      action: 'WEBSITE_CONFIG_RESET',
      entity: 'WebsiteSiteConfig',
      entityId: tenant.id,
    });
    return next;
  }

  private requireTenant() {
    const tenant = this.tenantContext.get();
    if (!tenant) throw new NotFoundException('Tenant context not found');
    return tenant;
  }
}

function mergeConfig(current: WebsiteSiteConfig, dto: UpdateWebsiteConfigDto): WebsiteSiteConfig {
  const localizedContent = mergeLocalizedContent(current.localizedContent, dto.localizedContent);
  const next = {
    ...current,
    theme: { ...current.theme, ...(dto.theme ?? {}) },
    header: { ...current.header, ...(dto.header ?? {}) },
    hero: { ...current.hero, ...(dto.hero ?? {}) },
    quickInfo: dto.quickInfo ?? current.quickInfo,
    about: { ...current.about, ...(dto.about ?? {}) },
    templeDirectory: { ...current.templeDirectory, ...(dto.templeDirectory ?? {}) },
    events: { ...current.events, ...(dto.events ?? {}) },
    gallery: { ...current.gallery, ...(dto.gallery ?? {}) },
    seva: { ...current.seva, ...(dto.seva ?? {}) },
    contact: { ...current.contact, ...(dto.contact ?? {}) },
    footer: { ...current.footer, ...(dto.footer ?? {}) },
    ...(localizedContent ? { localizedContent } : {}),
    version: current.version + 1,
  };

  return next as WebsiteSiteConfig;
}

function mergeLocalizedContent(
  current: WebsiteLocalizedContentMap | undefined,
  incoming: WebsiteLocalizedContentMap | undefined,
): WebsiteLocalizedContentMap | undefined {
  if (!incoming) return current;

  const next: WebsiteLocalizedContentMap = { ...current };
  for (const [locale, patch] of Object.entries(incoming) as [WebsiteLocale, WebsiteLocalizedContent][]) {
    const existing = current?.[locale] ?? {};
    const merged: WebsiteLocalizedContent = { ...existing, ...patch };

    if (patch.header) {
      const header = { ...existing.header, ...patch.header };
      if (existing.header?.navItems || patch.header.navItems) {
        header.navItems = { ...existing.header?.navItems, ...patch.header.navItems };
      }
      merged.header = header;
    }
    if (patch.hero) merged.hero = { ...existing.hero, ...patch.hero };
    if (patch.about) merged.about = { ...existing.about, ...patch.about };
    if (patch.templeDirectory) {
      merged.templeDirectory = { ...existing.templeDirectory, ...patch.templeDirectory };
    }
    if (patch.events) {
      const events = { ...existing.events, ...patch.events };
      const items = mergeLocalizedItemOverrides(existing.events?.items, patch.events.items);
      if (items) events.items = items;
      merged.events = events;
    }
    if (patch.gallery) {
      const gallery = { ...existing.gallery, ...patch.gallery };
      const items = mergeLocalizedItemOverrides(existing.gallery?.items, patch.gallery.items);
      if (items) gallery.items = items;
      merged.gallery = gallery;
    }
    if (patch.seva) {
      const seva = { ...existing.seva, ...patch.seva };
      const items = mergeLocalizedItemOverrides(existing.seva?.items, patch.seva.items);
      if (items) seva.items = items;
      merged.seva = seva;
    }
    if (patch.footer) merged.footer = { ...existing.footer, ...patch.footer };

    next[locale] = merged;
  }

  return next;
}

function mergeLocalizedItemOverrides<T extends object>(
  existing: Record<string, T> | undefined,
  incoming: Record<string, T> | undefined,
): Record<string, T> | undefined {
  if (!incoming) return existing;

  const merged = { ...existing };
  for (const [itemId, fields] of Object.entries(incoming)) {
    merged[itemId] = { ...(existing?.[itemId] ?? ({} as T)), ...fields };
  }
  return merged;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validateLocalizedContent(localizedContent: unknown): void {
  if (localizedContent == null) return;
  if (!isRecord(localizedContent)) {
    throw new BadRequestException('Localized website content must be an object');
  }

  const supportedLocales = new Set<WebsiteLocale>(['hi', 'mr', 'en', 'gu']);
  const supportedSections = new Set([
    'header', 'hero', 'about', 'templeDirectory', 'events', 'gallery', 'seva', 'footer',
  ]);

  for (const [locale, content] of Object.entries(localizedContent)) {
    if (!supportedLocales.has(locale as WebsiteLocale)) {
      throw new BadRequestException(`Unsupported website locale: ${locale}`);
    }
    if (!isRecord(content)) {
      throw new BadRequestException(`Localized website content for ${locale} must be an object`);
    }
    for (const section of Object.keys(content)) {
      if (!supportedSections.has(section)) {
        throw new BadRequestException(`Unsupported localized website section: ${section}`);
      }
    }
    for (const section of supportedSections) {
      const value = content[section];
      if (value !== undefined && !isRecord(value)) {
        throw new BadRequestException(`Localized website section ${section} for ${locale} must be an object`);
      }
    }

    for (const [section, field] of [
      ['header', 'navItems'],
      ['events', 'items'],
      ['gallery', 'items'],
      ['seva', 'items'],
    ]) {
      const sectionValue = content[section];
      if (isRecord(sectionValue) && sectionValue[field] !== undefined && !isRecord(sectionValue[field])) {
        throw new BadRequestException(`Localized website ${section} ${field} for ${locale} must be an object`);
      }
    }

    const events = isRecord(content.events) && isRecord(content.events.items) ? content.events.items : {};
    const gallery = isRecord(content.gallery) && isRecord(content.gallery.items) ? content.gallery.items : {};
    const seva = isRecord(content.seva) && isRecord(content.seva.items) ? content.seva.items : {};
    if (Object.keys(events).length > 20) {
      throw new BadRequestException(`Localized website ${locale} can have at most 20 event overrides`);
    }
    if (Object.keys(gallery).length > 30) {
      throw new BadRequestException(`Localized website ${locale} can have at most 30 gallery overrides`);
    }
    if (Object.keys(seva).length > 12) {
      throw new BadRequestException(`Localized website ${locale} can have at most 12 seva overrides`);
    }
  }
}

function validateWebsiteConfig(config: WebsiteSiteConfig): void {
  validateLocalizedContent(config.localizedContent);
  if (!config.hero?.title?.trim()) {
    throw new BadRequestException('Website hero title is required');
  }

  if (config.quickInfo.length > 8) {
    throw new BadRequestException('A website can have at most 8 quick information cards');
  }

  if (config.gallery.items.length > 30) {
    throw new BadRequestException('A website can have at most 30 gallery images');
  }

  if (config.events.items.length > 20) {
    throw new BadRequestException('A website can have at most 20 event cards');
  }

  if (config.seva.items.length > 12) {
    throw new BadRequestException('A website can have at most 12 seva actions');
  }

  if (config.templeDirectory.limit < 1 || config.templeDirectory.limit > 12) {
    throw new BadRequestException('Temple directory limit must be between 1 and 12');
  }
}
