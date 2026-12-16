import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { ShoppingBag, User, Menu, X, ArrowUpRight, ChevronDown, Search } from 'lucide-react';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import { useCart } from '../context/CartContext';
import './header.css';
import StoreSearch from './StoreSearch';
import DeliveryTicker from './DeliveryTicker';

export const Brand = ({ showWordmark = true }) => <span className="salt-brand"><img className="original-brand" src="/images/salt-fade-classic.svg" alt="" />{showWordmark && <span className="salt-brand-wordmark">SALT &amp; FADE<small>ISLAND WEAR / SRI LANKA</small></span>}</span>;
const Header = () => {
  const { userInfo, logout } = useUser();
  const { clearCart, cartItems, setIsCartOpen } = useCart();
  const [searchOpen, setSearchOpen] = useState(false);
  const [open, setOpen] = useState(false);
  const [collections, setCollections] = useState([]);
  const header = useRef(null);
  const menuToggle = useRef(null);
  const collectionCloseTimer = useRef(null);
  useEffect(() => () => window.clearTimeout(collectionCloseTimer.current), []);
  const openCollectionsOnHover = event => {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(min-width: 1025px) and (hover: hover)').matches) return;
    window.clearTimeout(collectionCloseTimer.current);
    event.currentTarget.open = true;
  };
  const closeCollectionsOnLeave = event => {
    if (event.pointerType !== 'mouse') return;
    const menu = event.currentTarget;
    window.clearTimeout(collectionCloseTimer.current);
    collectionCloseTimer.current = window.setTimeout(() => {
      if (!menu.contains(document.activeElement)) menu.open = false;
    }, 180);
  };
  const navigate = useNavigate();
  const location = useLocation();
  useEffect(() => { axios.get('/api/collections').then(({ data }) => setCollections(Array.isArray(data) ? data : [])).catch(() => {}); }, []);
  useEffect(() => { setOpen(false); setSearchOpen(false); header.current?.querySelectorAll('details[open]').forEach(node => node.open = false); }, [location.pathname, location.search]);
  useEffect(() => {
    const onKey = e => { if (e.key === 'Escape') { setOpen(false); header.current?.querySelectorAll('details[open]').forEach(node => node.open = false); menuToggle.current?.focus(); } };
    const onOutsideClick = e => { if (!header.current?.contains(e.target)) { setOpen(false); header.current?.querySelectorAll('details[open]').forEach(node => node.open = false); } };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutsideClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onOutsideClick); };
  }, [open]);
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1025px)');
    const closeOnDesktop = e => { if (e.matches) setOpen(false); };
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);
  const signOut = () => { setOpen(false); clearCart(); logout(); navigate('/'); };
  return <header ref={header} id="storefront-header" className="sun-header">
    <DeliveryTicker />
      <div className="sun-nav container">
        <div className="sun-nav-actions sun-nav-utilities">
          <button ref={menuToggle} type="button" className="sun-menu-toggle" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} aria-controls="sun-mobile-menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
          {userInfo ? <details className="sun-account sun-desktop-account" key={location.pathname + location.search}><summary aria-label="Account menu"><User size={24} /></summary><div className="sun-account-menu"><Link to="/profile">My account & orders</Link>{userInfo.isAdmin && <><Link to="/admin/productlist">Inventory</Link><Link to="/admin/collectionlist">Collections</Link><Link to="/admin/orderlist">Orders</Link><Link to="/admin/settings">Settings</Link></>}<button onClick={signOut}>Sign out</button></div></details> : <Link className="sun-desktop-account" to="/login" aria-label="Sign in"><User size={24} /></Link>}
          <button className="sun-search-toggle" type="button" aria-label="Search the store" onClick={() => { setOpen(false); setSearchOpen(true); }}><Search size={23} /></button>
        </div>
        <nav className="sun-desktop-nav sun-nav-left" aria-label="Shop navigation">
          <Link to="/">Home</Link>
          <Link to="/products?sort=latest">New arrivals</Link>
          <Link to="/products?type=preorder">Preorders</Link>
          <details className="collection-menu" onPointerEnter={openCollectionsOnHover} onPointerLeave={closeCollectionsOnLeave} key={location.pathname + location.search}><summary>Collections <ChevronDown size={13} /></summary><div className="collection-menu-panel store-mega-menu"><div><span className="store-kicker">EXPLORE THE SHOP</span><Link to="/products?sort=latest">New arrivals</Link><Link to="/products">All graphic tees</Link><Link to="/products?stock=available">Available now</Link></div><div><span className="store-kicker">OUR COLLECTIONS</span>{collections.map(collection => <Link key={collection._id} to={`/products?collection=${collection._id}&sort=latest`}>{collection.name}</Link>)}</div><Link className="store-mega-story" to="/about"><img src="/images/campaigns/tennis-mobile.jpg" alt="Salt & Fade tees, courtside" /><span>Made for days outside <ArrowUpRight size={15} /></span></Link></div></details>
        </nav>
        <Link className="sun-brand-link" to="/" aria-label="Salt & Fade home"><Brand showWordmark={false} /></Link>
        <nav className="sun-desktop-nav sun-nav-right" aria-label="About and contact">
          <Link to="/about">About</Link>
          <a href="https://wa.me/94771070544" target="_blank" rel="noreferrer">Contact</a>
        </nav>
        <div className="sun-nav-actions">
          <button type="button" className="sun-cart" onClick={() => setIsCartOpen(true)} aria-label={`Shopping bag, ${cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)} items`}><ShoppingBag size={28} /><span>{cartItems.reduce((sum, item) => sum + Number(item.qty || 0), 0)}</span></button>
        </div>
      </div>
      {open && <nav id="sun-mobile-menu" className="sun-mobile-nav" aria-label="Mobile navigation" onClick={event => { if (event.target.closest('a')) setOpen(false); }}>
        <Link to="/products?sort=latest">New arrivals <ArrowUpRight size={18} /></Link>
        <Link to="/products?type=preorder">Preorders <ArrowUpRight size={18} /></Link>
        <Link to="/products">All T-shirts <ArrowUpRight size={18} /></Link>
        <details className="sun-mobile-group"><summary>Collections <ChevronDown size={18} /></summary><div>{collections.map(c => <Link to={`/products?collection=${c._id}&sort=latest`} key={c._id}>{c.name}<ArrowUpRight size={15} /></Link>)}{!collections.length && <Link to="/products">Browse all tees</Link>}</div></details>
        <Link to="/about">Our story <ArrowUpRight size={18} /></Link>
        <a href="https://wa.me/94771070544" target="_blank" rel="noreferrer">Contact <ArrowUpRight size={18} /></a>
        {userInfo ? <details className="sun-mobile-group"><summary>Your account <ChevronDown size={18} /></summary><div><Link to="/profile">My account & orders</Link>{userInfo.isAdmin && <><Link to="/admin/productlist">Inventory</Link><Link to="/admin/collectionlist">Manage collections</Link><Link to="/admin/orderlist">Orders</Link><Link to="/admin/settings">Settings</Link></>}<button type="button" onClick={signOut}>Sign out</button></div></details> : <Link to="/login">Sign in <User size={18} /></Link>}
      </nav>}
      {searchOpen && <StoreSearch onClose={() => setSearchOpen(false)} />}
    </header>;
};
export default Header;
