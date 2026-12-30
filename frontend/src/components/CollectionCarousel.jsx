import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';

export default function CollectionCarousel({ collections }) {
  const rail = useRef(null);
  const lastTouch = useRef(0);

  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer = window.setInterval(() => {
      if (motion.matches || document.hidden || Date.now() - lastTouch.current < 6000 || (window.matchMedia('(hover: hover)').matches && node.matches(':hover')) || node.contains(document.activeElement)) return;
      if (node.scrollWidth <= node.clientWidth + 2) return;
      const atEnd = node.scrollLeft + node.clientWidth >= node.scrollWidth - 2;
      const card = node.firstElementChild;
      const gap = parseFloat(window.getComputedStyle(node).columnGap) || 0;
      node.scrollTo({ left: atEnd ? 0 : node.scrollLeft + (card?.getBoundingClientRect().width || node.clientWidth) + gap, behavior: 'smooth' });
    }, 4000);
    return () => window.clearInterval(timer);
  }, [collections]);

  return <section className="street-collections" aria-labelledby="street-collections-title">
    <div><p>ORIGINAL GRAPHICS. A LITTLE ISLAND SOUL.</p><h2 id="street-collections-title">Our collections</h2></div>
    <nav ref={rail} className="street-collection-grid" aria-label="Shop collections" onTouchStart={() => { lastTouch.current = Date.now(); }} onTouchEnd={() => { lastTouch.current = Date.now(); }}>{collections.map(collection => <Link key={collection._id} to={`/products?collection=${collection._id}&sort=latest`}><img src={collection.image || '/images/campaigns/tennis-mobile.jpg'} alt={collection.name} loading="lazy" /><span><small>ORIGINAL ISLAND GRAPHICS</small><strong>{collection.name}</strong></span></Link>)}</nav>
    <div className="street-collections-actions"><Link className="store-underlined-link" to="/products">Explore all tees <ArrowUpRight size={16} /></Link></div>
  </section>;
}
