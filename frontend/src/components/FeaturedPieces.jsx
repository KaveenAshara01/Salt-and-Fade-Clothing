import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';

export default function FeaturedPieces({ products, status }) {
  const rail = useRef(null);
  const id = useId();
  const [active, setActive] = useState(0);
  const items = products.slice(0, 8);
  const selected = items[Math.min(active, Math.max(0, items.length - 1))];
  useEffect(() => { setActive(0); if (rail.current) rail.current.scrollLeft = 0; }, [products.map(p => p._id).join(',')]);
  const choose = index => {
    const node = rail.current;
    const card = node?.children[index];
    if (!card) return;
    setActive(index);
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    node.scrollTo({ left: card.offsetLeft - node.offsetLeft - (node.clientWidth - card.clientWidth) / 2, behavior: motion ? 'instant' : 'smooth' });
  };
  return <section className="street-featured" aria-labelledby={`${id}-title`}>
    <div className="street-featured-heading"><h2 id={`${id}-title`}>The island lineup</h2><span>ORIGINAL GRAPHICS. EVERYDAY ESCAPES.</span></div>
    {status === 'ready' && items.length ? <><div ref={rail} className="street-featured-rail" id={`${id}-rail`} aria-label="Featured tees">{items.map((product, index) => <button key={product._id} className={index === active ? 'is-selected' : ''} type="button" aria-pressed={index === active} aria-label={`Feature ${product.name}`} onClick={() => choose(index)}><img src={product.images?.[0]?.url || '/images/salt-fade-bright.svg'} alt={product.name} loading="lazy" /></button>)}</div><div className="street-featured-bottom"><div aria-live="polite"><h3>{selected.name}</h3><p>Rs. {Number(selected.price).toLocaleString()}</p></div><div className="street-featured-controls"><button type="button" aria-label="Previous featured tee" aria-controls={`${id}-rail`} disabled={active === 0} onClick={() => choose(active - 1)}><ChevronLeft size={18} /></button><span>{active + 1} / {items.length}</span><button type="button" aria-label="Next featured tee" aria-controls={`${id}-rail`} disabled={active === items.length - 1} onClick={() => choose(active + 1)}><ChevronRight size={18} /></button></div><Link className="sun-button" to={`/product/${selected._id}`}>View piece <ArrowRight size={17} /></Link></div></> : <p className="street-featured-message" role={status === 'error' ? 'alert' : 'status'}>{status === 'loading' ? 'Loading the island lineup…' : status === 'error' ? 'We could not load the tees. Please refresh to try again.' : 'New graphics are on the way.'}</p>}
  </section>;
}
