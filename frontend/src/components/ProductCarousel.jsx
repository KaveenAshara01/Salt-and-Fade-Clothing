import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import QuickShop from './QuickShop';

const money = value => new Intl.NumberFormat('en-LK', { style: 'currency', currency: 'LKR', maximumFractionDigits: 0 }).format(value);
export function ProductCard({ product }) {
  const soldOut = product.isPreorder ? product.preorderReserved >= product.preorderLimit : !product.countInStock || Object.values(product.countInStock).reduce((sum, n) => sum + Number(n), 0) === 0;
  const [quickShop, setQuickShop] = useState(false);
  const [touchRevealed, setTouchRevealed] = useState(false);
  const card = useRef(null);
  useEffect(() => {
    if (!touchRevealed) return;
    const dismiss = event => { if (!card.current?.contains(event.target)) setTouchRevealed(false); };
    document.addEventListener('pointerdown', dismiss);
    return () => document.removeEventListener('pointerdown', dismiss);
  }, [touchRevealed]);
  const revealQuickShop = event => {
    if (soldOut || touchRevealed || event.detail === 0) return;
    if (event.nativeEvent.pointerType === 'touch' || window.matchMedia('(hover: none)').matches) {
      setTouchRevealed(true);
    }
  };
  return <article ref={card} className={`sun-product${touchRevealed ? ' is-touch-revealed' : ''}`} onClickCapture={event => { if (event.target.closest('.sun-product-image-link')) revealQuickShop(event); }}>
    <div className="sun-product-photo"><Link className="sun-product-image-link" to={`/product/${product._id}`}><img loading="lazy" src={product.images?.[0]?.url || '/images/salt-fade-bright.svg'} alt={product.name} />{product.images?.[1]?.url && <img className="product-alternate" src={product.images[1].url} alt="" loading="lazy" />}</Link>{(soldOut || product.isPreorder) && <span className="product-label">{soldOut ? 'Sold out' : 'Preorder'}</span>}{!soldOut && !product.isPreorder && <button className="product-view" type="button" onClick={() => setQuickShop(true)} aria-label={`Quick shop ${product.name}`}>Quick shop <ArrowUpRight size={16} /></button>}</div>
    <Link className="sun-product-info" to={`/product/${product._id}`}><span className="product-collection-name">{product.collectionRef?.name || 'Island graphic tee'}</span><h3>{product.name}</h3><span>{money(product.price)}</span></Link>
    {quickShop && <QuickShop product={product} onClose={() => setQuickShop(false)} />}
  </article>;
}

export default function ProductCarousel({ title, eyebrow = 'SALT & FADE / T-SHIRTS', products, children, status = 'ready', to = '/products?sort=latest', campaign, description, mobileShopAllAtEnd = false }) {
  const rail = useRef(null);
  const id = useId();
  const productKey = products.map(product => product._id).join(',');
  const [edges, setEdges] = useState({ start: true, end: true });
  const update = () => {
    const node = rail.current;
    if (node) setEdges({ start: node.scrollLeft <= 2, end: node.scrollLeft + node.clientWidth >= node.scrollWidth - 2 });
  };
  useEffect(() => {
    const node = rail.current;
    if (!node) return;
    const observer = new ResizeObserver(update);
    observer.observe(node);
    node.scrollLeft = 0;
    update();
    return () => observer.disconnect();
  }, [productKey, status]);
  const browse = direction => rail.current?.scrollBy({ left: direction * rail.current.clientWidth, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  return <section className={`home-product-carousel container${campaign ? ' home-product-carousel--mixed' : ''}${mobileShopAllAtEnd ? ' home-product-carousel--mobile-shop-end' : ''}`} aria-labelledby={`${id}-title`}>
    <div className="home-carousel-heading"><div><span className="eyebrow">{eyebrow}</span><h2 id={`${id}-title`}>{title}</h2>{description && <p className="home-carousel-description">{description}</p>}</div><div className="home-carousel-actions"><Link className="text-link" to={to}>Shop all <ArrowUpRight size={17} /></Link><div className="home-carousel-controls"><button type="button" onClick={() => browse(-1)} disabled={edges.start || !products.length || status !== 'ready'} aria-label={`Previous ${title}`} aria-controls={`${id}-rail`}><ChevronLeft size={18} /></button><button type="button" onClick={() => browse(1)} disabled={edges.end || !products.length || status !== 'ready'} aria-label={`Next ${title}`} aria-controls={`${id}-rail`}><ChevronRight size={18} /></button></div></div></div>
    {children}
    <div className="home-carousel-row">
      {campaign && <Link className="home-carousel-campaign" to={campaign.to || to} aria-label={`Explore ${title}`}><img src={campaign.src} alt={campaign.alt} loading="lazy" style={{ '--campaign-position': campaign.position || 'center' }} /></Link>}
      <div className="home-carousel-products">{status === 'loading' ? <p className="catalog-message" role="status">Loading the latest tees…</p> : status === 'error' ? <div className="catalog-message" role="alert"><p>We couldn’t load the tees. Please try again.</p><button className="text-link" onClick={() => window.location.reload()}>Try again</button></div> : !products.length ? <p className="catalog-message" role="status">No tees in this collection just yet.</p> : <div ref={rail} id={`${id}-rail`} className="home-product-rail" onScroll={update}>{products.map(product => <ProductCard key={product._id} product={product} />)}{mobileShopAllAtEnd && <Link className="home-carousel-shop-end" to={to}>Shop all <ArrowUpRight size={18} /></Link>}</div>}</div>
    </div>
  </section>;
}
