import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ChevronLeft, ChevronRight } from 'lucide-react';
import axios from 'axios';
import { useCart } from '../context/CartContext';
import { PRODUCT_SIZES, sizeStock } from '../utils/productSelection';
import useModalDialog from '../hooks/useModalDialog';

export default function QuickShop({ product, onClose }) {
  const dialog = useModalDialog();
  const title = useId();
  const { addToCart, cartItems } = useCart();
  const [size, setSize] = useState('');
  const [image, setImage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [current, setCurrent] = useState(product);
  const request = useRef(null);
  useEffect(() => () => request.current?.abort(), []);
  const photos = current.images?.length ? current.images : [{ url: '/images/salt-fade-bright.svg' }];
  const available = selected => sizeStock(current, selected) - Number(cartItems.find(item => item.product === current._id && item.size === selected)?.qty || 0);
  const add = async () => {
    if (!size || busy) return;
    setBusy(true); setError('');
    try {
      request.current = new AbortController();
      const { data } = await axios.get(`/api/products/${product._id}`, { signal: request.current.signal });
      setCurrent(data);
      const existing = Number(cartItems.find(item => item.product === data._id && item.size === size)?.qty || 0);
      if (sizeStock(data, size) <= existing) { setError('This size is no longer available. Please choose another.'); setSize(''); return; }
      onClose();
      addToCart(data, size, existing + 1);
    } catch { if (!request.current?.signal.aborted) setError('We could not add this tee. Please try again.'); }
    finally { setBusy(false); }
  };
  return <dialog ref={dialog} className="store-dialog quick-shop" aria-labelledby={title} onCancel={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}><div className="store-dialog-inner">
    <button className="quick-shop-close" type="button" aria-label="Close quick shop" onClick={onClose}><X /></button>
    <div className="quick-shop-photo"><img src={photos[image]?.url || photos[0].url} alt={current.name} />{photos.length > 1 && <div><button type="button" aria-label="Previous product image" onClick={() => setImage(i => (i - 1 + photos.length) % photos.length)}><ChevronLeft size={18} /></button><span>{image + 1} / {photos.length}</span><button type="button" aria-label="Next product image" onClick={() => setImage(i => (i + 1) % photos.length)}><ChevronRight size={18} /></button></div>}</div>
    <div className="quick-shop-info"><span className="store-kicker">SALT & FADE / ISLAND WEAR</span><h2 id={title}>{current.name}</h2><p>Rs. {Number(current.price).toLocaleString()}</p><fieldset><legend>Select size {size && `— ${size}`}</legend><div>{PRODUCT_SIZES.map(item => <button key={item} type="button" disabled={available(item) <= 0 || busy} aria-pressed={size === item} onClick={() => { setSize(item); setError(''); }}>{item}</button>)}</div></fieldset>{error && <p role="alert" className="store-error">{error}</p>}<button className="sun-button" type="button" disabled={!size || busy} onClick={add}>{busy ? 'Adding…' : size ? 'Add to bag' : 'Choose your size'}</button><p className="quick-shop-delivery">Complimentary delivery on orders of Rs. 9,000 and above.</p><Link className="store-underlined-link" to={`/product/${current._id}`} onClick={onClose}>View full details</Link></div>
  </div></dialog>;
}
