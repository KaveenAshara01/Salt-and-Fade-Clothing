import { useEffect, useRef, useState } from 'react';
import CampaignBanner from './CampaignBanner';
import { editorialCampaigns } from '../content/editorialCampaigns';

const slides = [
  { name: 'float', ...editorialCampaigns.float, eyebrow: 'OFF DUTY / ON ISLAND TIME', title: <>TAKE IT EASY.<br /><em>MAKE IT YOURS.</em></>, description: 'Your favourite tee. Nowhere else to be.', cta: 'Find your everyday tee', secondaryTo: '/about', secondaryLabel: 'Meet Salt & Fade', primary: true },
  { name: 'beach-cricket', desktop: '/images/new%20images/beach-cricket-banner.png', mobile: '/images/new%20images/ocean-friends-portrait.png', alt: 'Friends enjoying a day by the ocean in Salt & Fade tees', eyebrow: 'ISLAND DAYS / PLAY OUTSIDE', title: <>MADE FOR<br /><em>DAYS LIKE THESE.</em></>, description: 'Good company. Easy days. Island-made style.', cta: 'Explore the collection' },
  { name: 'island-road', desktop: '/images/new%20images/island-road-banner.png', mobile: '/images/new%20images/coconut-street-portrait.png', alt: 'Salt & Fade island style on a sunny day', eyebrow: 'SALT & FADE / ISLAND TIME', title: <>TAKE THE<br /><em>SCENIC ROUTE.</em></>, description: 'Original graphics for wherever the day leads.', cta: 'Shop the tees' },
  { name: 'coastal-train', desktop: '/images/new%20images/coastal-train-banner.png', mobile: '/images/new%20images/market-island-portrait.png', alt: 'Salt & Fade island wear inspired by Sri Lanka', eyebrow: 'SRI LANKA / ON THE MOVE', title: <>A LITTLE<br /><em>ISLAND SOUL.</em></>, description: 'Take a piece of the island with you.', cta: 'Discover the collection' },
  { name: 'tuk-tuk', desktop: '/images/new%20images/tuk-tuk-banner.png', mobile: '/images/new%20images/ocean-friends-portrait.png', alt: 'Friends in Salt & Fade tees on an island day out', eyebrow: 'GOOD COMPANY / GOOD DAYS', title: <>GO WHERE<br /><em>THE DAY TAKES YOU.</em></>, description: 'Made for the moments in between.', cta: 'Shop island essentials' },
  { name: 'sunshine', ...editorialCampaigns.sunshine, eyebrow: 'SALT & FADE / DAYS OUTSIDE', title: <>A LITTLE SUN.<br /><em>A LOT OF YOU.</em></>, description: 'Original island graphics. A brighter kind of everyday.', cta: 'Shop the latest', secondaryTo: '/about', secondaryLabel: 'Our island story' },
  { name: 'tennis', desktop: '/images/campaigns/tennis-desktop.jpg', mobile: '/images/campaigns/tennis-mobile.jpg', alt: 'Salt & Fade tennis campaign', eyebrow: 'COURTSIDE / ISLAND TIME', title: <>PLAY YOUR<br /><em>OWN GAME.</em></>, description: 'Original island tees. Made for days outside.', cta: 'Shop the tees', secondaryTo: '/about', secondaryLabel: 'Our island story' },
  { name: 'skate', ...editorialCampaigns.skate, eyebrow: 'ISLAND ROOTS / FREE SPIRIT', title: <>GO YOUR<br /><em>OWN WAY.</em></>, description: 'Original graphics for wherever the day takes you.', cta: 'Find your next tee', secondaryTo: '/about', secondaryLabel: 'Our island story' },
  { name: 'beach', ...editorialCampaigns.beach, eyebrow: 'SUN ON YOUR SKIN / SALT IN THE AIR', title: <>CHASE THE<br /><em>GOOD DAYS.</em></>, description: 'Easy tees. Barefoot days. Your kind of island life.', cta: 'Shop island essentials', secondaryTo: '/about', secondaryLabel: 'Meet Salt & Fade' },
  { name: 'frame', ...editorialCampaigns.frame, eyebrow: 'YOUR STYLE / YOUR PERSPECTIVE', title: <>YOUR OWN<br /><em>POINT OF VIEW.</em></>, description: 'A little island character. Worn your way.', cta: 'Make it yours', secondaryTo: '/about', secondaryLabel: 'Our island story' },
];

export default function CampaignSlideshow() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const root = useRef(null);
  const touch = useRef(null);
  const advance = direction => setActive(index => (index + direction + slides.length) % slides.length);
  const running = !paused && !focused && visible && !reduced;
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const change = () => setReduced(preference.matches);
    const visibility = () => setVisible(!document.hidden);
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting && !document.hidden));
    observer.observe(root.current);
    preference.addEventListener('change', change);
    document.addEventListener('visibilitychange', visibility);
    return () => { observer.disconnect(); preference.removeEventListener('change', change); document.removeEventListener('visibilitychange', visibility); };
  }, []);
  useEffect(() => {
    if (!running) return;
    const timer = window.setTimeout(() => advance(1), 6000);
    return () => window.clearTimeout(timer);
  }, [active, running]);
  return <div ref={root} className="campaign-slideshow" role="region" aria-roledescription="carousel" aria-label="Salt & Fade campaigns"
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false); }}
    onTouchStart={event => { touch.current = [event.touches[0].clientX, event.touches[0].clientY]; }}
    onTouchEnd={event => { if (!touch.current) return; const dx = event.changedTouches[0].clientX - touch.current[0]; const dy = event.changedTouches[0].clientY - touch.current[1]; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) advance(dx < 0 ? 1 : -1); touch.current = null; }}>
    {slides.map((slide, index) => <div key={slide.name} className={`campaign-slide${index === active ? ' is-active' : ''}`} aria-hidden={index !== active} inert={index !== active ? true : undefined} role="group" aria-roledescription="slide" aria-label={`${index + 1} of ${slides.length}`}><CampaignBanner {...slide} /></div>)}
    <button className="campaign-rotation-toggle" type="button" aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? 'Resume banner rotation' : 'Pause banner rotation'}</button>
  </div>;
}
