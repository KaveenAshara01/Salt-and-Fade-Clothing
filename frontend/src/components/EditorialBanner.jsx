import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { editorialCampaigns } from '../content/editorialCampaigns';

export function EditorialPicture({ campaign, portrait = false, eager = false, className = '' }) {
  const photo = editorialCampaigns[campaign];
  return <picture className={`editorial-picture ${className}`}><source media="(max-width: 600px)" srcSet={photo.mobile} /><img src={portrait ? photo.mobile : photo.desktop} alt={photo.alt} loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : 'auto'} /></picture>;
}

export default function EditorialBanner({ campaign, eyebrow = 'SALT & FADE / ISLAND WEAR', title, description, to = '/products', cta, primary = false, compact = false, portrait = false, className = '' }) {
  const id = useId();
  const Heading = primary ? 'h1' : 'h2';
  return <section className={`editorial-banner editorial-banner--${campaign}${compact ? ' editorial-banner--compact' : ''}${portrait ? ' editorial-banner--portrait' : ''} ${className}`} aria-labelledby={id}>
    <EditorialPicture campaign={campaign} eager={primary} portrait={portrait} />
    <div className="editorial-banner-copy"><span className="store-kicker">{eyebrow}</span><Heading id={id}>{title}</Heading>{description && <p>{description}</p>}{cta && <Link className="sun-button" to={to}>{cta}<ArrowUpRight size={17} /></Link>}</div>
  </section>;
}
