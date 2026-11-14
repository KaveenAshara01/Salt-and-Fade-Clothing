import { useEffect, useId, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, X, ArrowRight } from 'lucide-react';
import axios from 'axios';
import useModalDialog from '../hooks/useModalDialog';

export default function StoreSearch({ onClose }) {
  const dialog = useModalDialog();
  const title = useId();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState([]);
  const [status, setStatus] = useState('loading');
  useEffect(() => {
    const controller = new AbortController();
    axios.get('/api/products?sort=latest', { signal: controller.signal }).then(({ data }) => { setProducts(data); setStatus('ready'); }).catch(() => { if (!controller.signal.aborted) setStatus('error'); });
    return () => controller.abort();
  }, []);
  const matches = products.filter(p => `${p.name} ${p.collectionRef?.name || ''}`.toLowerCase().includes(query.trim().toLowerCase())).slice(0, 6);
  const submit = event => { event.preventDefault(); navigate(`/products?q=${encodeURIComponent(query.trim())}`); onClose(); };
  return <dialog ref={dialog} className="store-dialog store-search" aria-labelledby={title} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="store-dialog-inner"><div className="store-dialog-heading"><h2 id={title}>Find your island state of mind.</h2><button type="button" onClick={onClose} aria-label="Close search"><X /></button></div>
      <form className="store-search-form" onSubmit={submit}><Search size={22} /><input autoFocus aria-label="Search tees and collections" placeholder="Search tees, graphics, collections…" value={query} onChange={event => setQuery(event.target.value)} /><button type="submit" aria-label="Search all products"><ArrowRight /></button></form>
      <p className="store-search-label">{query ? `Results for “${query}”` : 'Explore the latest'}</p>
      {status === 'loading' ? <p role="status">Loading tees…</p> : status === 'error' ? <p role="alert">Search previews are unavailable. <Link onClick={onClose} to="/products">Browse all tees</Link></p> : matches.length ? <div className="store-search-results">{matches.map(p => <Link key={p._id} to={`/product/${p._id}`} onClick={onClose}><img src={p.images?.[0]?.url || '/images/salt-fade-bright.svg'} alt="" /><span>{p.name}<small>Rs. {Number(p.price).toLocaleString()}</small></span><ArrowRight size={16} /></Link>)}</div> : <p role="status">No matching tees. Try “island” or “surf”.</p>}
      <Link className="store-underlined-link" onClick={onClose} to={`/products${query ? `?q=${encodeURIComponent(query.trim())}` : ''}`}>View all {query ? 'results' : 'tees'} <ArrowRight size={16} /></Link>
    </div>
  </dialog>;
}
