import Image from "next/image";

interface TenantImageProps {
  src: string;
  alt: string;
  sizes: string;
  className?: string;
}

/**
 * Tenant-owned media may come from arbitrary HTTPS origins. Keep it out of
 * Next's server-side image optimizer until an approved CDN/loader policy is
 * configured; fill still reserves layout space and the browser lazy-loads it.
 */
export function TenantImage({ src, alt, sizes, className }: TenantImageProps) {
  return (
    <Image
      src={src}
      alt={alt}
      fill
      sizes={sizes}
      unoptimized
      loading="lazy"
      className={className}
    />
  );
}

/** Small decorative tenant mark; adjacent text already names the temple. */
export function TenantLogo({ src }: { src: string }) {
  return (
    <Image
      src={src}
      alt=""
      width={42}
      height={42}
      unoptimized
      className="tenant-logo"
    />
  );
}
