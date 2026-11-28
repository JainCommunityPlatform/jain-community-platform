export interface PublicTemple {
  id: string;
  slug: string;
  name: string;
  hostname: string;
  city?: string;
  state?: string;
  address?: string;
  primaryImageUrl?: string;
}

export function templeWebsiteHref(hostname: string): string | undefined {
  const normalized = hostname.trim().toLowerCase();
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(normalized)) {
    return undefined;
  }
  return `https://${normalized}`;
}
