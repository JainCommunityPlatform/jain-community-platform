import Link from "next/link";

import {
  formatCampaignTarget,
  getCampaignCopy,
  type PublicGivingCampaign,
} from "@/lib/giving";

interface CampaignsSectionProps {
  campaigns: PublicGivingCampaign[];
  locale: string;
  hasContact: boolean;
}

export function CampaignsSection({
  campaigns,
  locale,
  hasContact,
}: CampaignsSectionProps) {
  const copy = getCampaignCopy(locale);

  return (
    <section className="campaigns-section section-wrap" id="campaigns" aria-labelledby="campaigns-heading">
      <div className="campaigns-section-heading">
        <div>
          <p className="section-kicker">{copy.eyebrow}</p>
          <h2 id="campaigns-heading">{copy.sectionTitle}</h2>
          <p>{copy.description}</p>
        </div>
        <Link className="campaigns-all-link" href="/campaigns">
          {copy.viewAll} <span aria-hidden="true">↗</span>
        </Link>
      </div>

      <div className="campaigns-grid">
        {campaigns.slice(0, 3).map((campaign) => {
          const target = formatCampaignTarget(campaign, locale);
          return (
            <article className="campaign-card" key={campaign.id}>
              <span className="campaign-card-status">{copy.active}</span>
              <h3>{campaign.name}</h3>
              {campaign.description ? <p>{campaign.description}</p> : null}
              {target ? (
                <div className="campaign-target">
                  <span>{copy.target}</span>
                  <strong>{target}</strong>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <p className="campaigns-disclaimer">{copy.disclaimer}</p>
      {hasContact ? (
        <Link className="campaigns-contact-link" href="/contact">
          {copy.contact} <span aria-hidden="true">↗</span>
        </Link>
      ) : null}
    </section>
  );
}
