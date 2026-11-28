import Link from "next/link";
import { TenantImage } from "./tenant-image";

import { safeHref, type WebsiteSiteConfig } from "@/lib/website";

type WebsiteEventCard = WebsiteSiteConfig["events"]["items"][number];

interface EventCardProps {
  event: WebsiteEventCard;
  compact?: boolean;
}

export function EventCard({ event, compact = false }: EventCardProps) {
  const eventHref = event.id.trim()
    ? "/events/" + encodeURIComponent(event.id)
    : undefined;
  const ctaHref = safeHref(event.ctaUrl);
  const imageUrl = event.imageUrl?.startsWith("https://")
    ? event.imageUrl
    : undefined;

  return (
    <article className={"event-card" + (compact ? " event-card-compact" : "")}>
      {imageUrl ? (
        <div className="event-card-image">
          <TenantImage src={imageUrl} alt="" sizes={compact ? "(max-width: 680px) 76px, 128px" : "(max-width: 680px) 104px, 128px"} />
        </div>
      ) : (
        <div className="event-card-symbol" aria-hidden="true">✳</div>
      )}
      <div className="event-card-copy">
        {event.badge ? <span className="event-card-badge">{event.badge}</span> : null}
        {event.dateLabel ? <p className="event-card-date">{event.dateLabel}</p> : null}
        <h3>
          {eventHref
            ? <Link href={eventHref}>{event.title}</Link>
            : event.title}
        </h3>
        {event.description ? <p className="event-card-description">{event.description}</p> : null}
        {ctaHref ? (
          <a className="text-link" href={ctaHref}>
            {event.ctaLabel ?? "और जानें"} <span aria-hidden="true">→</span>
          </a>
        ) : eventHref ? (
          <Link className="text-link" href={eventHref}>विवरण देखें <span aria-hidden="true">→</span></Link>
        ) : null}
      </div>
    </article>
  );
}
