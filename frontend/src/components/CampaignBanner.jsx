import { useId } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function CampaignBanner({ name, desktop, mobile, alt, title, eyebrow, description, to = '/products', cta = 'Shop T-shirts', primary = false, artwork = false, secondaryTo, secondaryLabel }) {
  const titleId = useId();
  const Heading = primary ? 'h1' : 'h2';
  const photo = <picture><source media="(max-width: 600px)" srcSet={mobile || desktop} /><img src={desktop} alt={alt} loading={primary ? 'eager' : 'lazy'} fetchPriority={primary ? 'high' : 'auto'} /></picture>;
  if (artwork) return <section className={`campaign-banner campaign-banner--artwork campaign-banner--${name}`} aria-label={title}><Link to={to} aria-label={`${title} — ${cta}`}>{photo}</Link></section>;
  return <section className={`campaign-banner campaign-banner--${name}`} aria-labelledby={titleId}>
    {photo}
    <div className="campaign-banner-copy"><span className="eyebrow">{eyebrow}</span><Heading id={titleId}>{title}</Heading><p>{description}</p><div className="campaign-banner-buttons"><Link className="sun-button" to={to}>{cta}<ArrowUpRight size={18} /></Link>{secondaryTo && <Link className="sun-button sun-button-secondary" to={secondaryTo}>{secondaryLabel}</Link>}</div></div>
  </section>;
}
