import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, X } from 'lucide-react';
import axios from 'axios';
import EditorialBanner from '../components/EditorialBanner';
import { ProductCard } from '../components/ProductCarousel';
import { PRODUCT_SIZES, sizeStock, totalStock } from '../utils/productSelection';
import useModalDialog from '../hooks/useModalDialog';

function FilterDialog({ children, onClose }) {
  const dialog = useModalDialog();
  return <dialog ref={dialog} className="store-dialog catalog-filter-dialog" aria-label="Filter products" onCancel={onClose} onClick={e => { if (e.target === e.currentTarget) onClose(); }}><div className="store-dialog-inner"><div className="store-dialog-heading"><h2>Filter tees</h2><button type="button" onClick={onClose} aria-label="Close filters"><X /></button></div>{children}<button className="sun-button" type="button" onClick={onClose}>Show products</button></div></dialog>;
}

export default function ShopScreen() {
  const [params, setParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [status, setStatus] = useState('loading');
  const [retry, setRetry] = useState(0);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const query = params.get('q') || '';
  const collection = params.get('collection') || '';
  const preorderOnly = params.get('type') === 'preorder';
  const sort = params.get('sort') || 'latest';
  const size = params.get('size') || '';
  const inStock = params.get('stock') === 'available';
  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    axios.get('/api/products', { signal: controller.signal }).then(({ data }) => { if (!Array.isArray(data)) throw new Error('Unexpected products response'); setProducts(data); setStatus('ready'); }).catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    axios.get('/api/collections', { signal: controller.signal }).then(({ data }) => setCollections(Array.isArray(data) ? data : [])).catch(() => {});
    return () => controller.abort();
  }, [retry]);
  const change = (key, value) => setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set(key, value); else next.delete(key); return next; });
  const visible = useMemo(() => products.filter(product => {
    const collectionId = product.collectionRef?._id || product.collectionRef;
    return (!preorderOnly || product.isPreorder) && (!collection || collectionId === collection) && (!inStock || (product.isPreorder ? product.preorderReserved < product.preorderLimit : totalStock(product) > 0)) && (!size || (product.isPreorder ? product.preorderReserved < product.preorderLimit : sizeStock(product, size) > 0)) && `${product.name} ${product.collectionRef?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase());
  }).sort((a, b) => sort === 'priceAsc' ? a.price - b.price : sort === 'priceDesc' ? b.price - a.price : (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)), [products, collection, inStock, size, query, sort, preorderOnly]);
  const ShopHeading = query ? 'h1' : 'h2';
  const activeCollection = collections.find(item => item._id === collection);
  const filters = <div className="catalog-filter-content"><fieldset><legend>Collection</legend><label><input type="radio" name={filtersOpen ? 'mobile-collection' : 'collection'} checked={!collection} onChange={() => change('collection', '')} /> All tees</label>{collections.map(item => <label key={item._id}><input type="radio" name={filtersOpen ? 'mobile-collection' : 'collection'} checked={collection === item._id} onChange={() => change('collection', item._id)} /> {item.name}</label>)}</fieldset><fieldset><legend>Size</legend><div className="catalog-size-options">{PRODUCT_SIZES.map(item => <button type="button" key={item} aria-pressed={size === item} onClick={() => change('size', size === item ? '' : item)}>{item}</button>)}</div></fieldset><fieldset><legend>Availability</legend><label><input type="checkbox" checked={inStock} onChange={e => change('stock', e.target.checked ? 'available' : '')} /> In stock only</label></fieldset><button className="store-underlined-link" type="button" onClick={() => setParams(query ? { q: query } : {})}>Clear filters</button></div>;
  return <div className="coastal-catalog editorial-store">{!query && <EditorialBanner campaign={/surf|sea/i.test(activeCollection?.name || '') ? 'beach' : 'frame'} title={activeCollection?.name || <>YOUR OWN<br />POINT OF VIEW.</>} description="Find the graphic that feels like you." primary compact className="catalog-campaign" />}<div className="catalog-intro"><nav aria-label="Breadcrumb"><Link to="/">Home</Link><span>/</span><span>Shop</span></nav><span className="store-kicker">ORIGINAL ISLAND GRAPHICS</span><ShopHeading className="catalog-heading">{query ? `Search: ${query}` : activeCollection?.name || 'Find your everyday escape.'}</ShopHeading><p>Graphic tees for sun-soaked days and wherever the island takes you.</p></div>
    <div className="catalog-toolbar"><button type="button" className="catalog-mobile-filter" onClick={() => setFiltersOpen(true)}><SlidersHorizontal size={17} /> Filters{(collection || size || inStock) ? ' (active)' : ''}</button><span role="status">{status === 'ready' ? `${visible.length} products` : status === 'loading' ? 'Loading tees...' : 'Products unavailable'}</span><label>Sort by <select aria-label="Sort products" value={sort} onChange={e => change('sort', e.target.value)}><option value="latest">Latest arrivals</option><option value="priceAsc">Price: low to high</option><option value="priceDesc">Price: high to low</option></select></label></div>
    <div className="catalog-body"><aside className="catalog-sidebar" aria-label="Product filters">{filters}</aside><section className="catalog-results" aria-label="Products">{query && <button type="button" className="catalog-query" onClick={() => change('q', '')}>Clear search: {query} <X size={13} /></button>}{status === 'loading' ? <div className="catalog-skeleton" aria-hidden="true">{Array.from({ length: 6 }, (_, i) => <div key={i} />)}</div> : status === 'error' ? <div className="catalog-empty" role="alert"><h2>Let's try that again.</h2><p>We couldn't load the tees.</p><button className="sun-button" type="button" onClick={() => setRetry(n => n + 1)}>Try again</button></div> : visible.length ? <div className="catalog-product-grid">{visible.map(product => <ProductCard key={product._id} product={product} />)}</div> : <div className="catalog-empty"><h2>No tees found just yet.</h2><p>Try another search or clear your filters.</p><button className="store-underlined-link" type="button" onClick={() => setParams({})}>Browse all tees</button></div>}</section></div>
    {filtersOpen && <FilterDialog onClose={() => setFiltersOpen(false)}>{filters}</FilterDialog>}
  </div>;
}
