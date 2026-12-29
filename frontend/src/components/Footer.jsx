import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Instagram, Facebook, ArrowUpRight, ChevronDown, Truck, RefreshCw } from 'lucide-react';
import { Brand } from './Header';
import WhatsAppIcon from './WhatsAppIcon';
import { whatsappLink } from '../utils/whatsapp';

function FooterLinks({ title, children }) {
  const [open, setOpen] = useState(() => window.matchMedia('(min-width: 761px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 761px)');
    const update = () => setOpen(media.matches);
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);
  return <details className="coastal-footer-links" open={open} onToggle={e => setOpen(e.currentTarget.open)}><summary>{title}<ChevronDown size={15} /></summary><div>{children}</div></details>;
}
export default function Footer() {
  return <footer className="coastal-footer">
    <div className="coastal-footer-services"><div><Truck size={23} /><span>Island-wide delivery<small>Complimentary on orders Rs. 9,000+</small></span></div><Link to="/returns"><RefreshCw size={23} /><span>Returns & exchanges<small>Find the details before you shop</small></span><ArrowUpRight size={15} /></Link><a href={whatsappLink()} target="_blank" rel="noreferrer"><WhatsAppIcon size={23} /><span>Here to help<small>Talk to us on WhatsApp</small></span><ArrowUpRight size={15} /></a></div>
    <div className="coastal-footer-main"><div className="coastal-footer-brand"><Link to="/" aria-label="Salt & Fade home"><Brand /></Link><h2>A little island.<br />A lot of sunshine.</h2><p>Independent island wear from Sri Lanka.<br />Original graphics. An everyday escape.</p><div className="coastal-socials"><a href="https://www.instagram.com/salt_and_fade" target="_blank" rel="noreferrer" aria-label="Salt & Fade on Instagram"><Instagram size={20} /></a><a href="https://www.facebook.com/share/1GSfTBfHgc/" target="_blank" rel="noreferrer" aria-label="Salt & Fade on Facebook"><Facebook size={20} /></a><a href={whatsappLink()} target="_blank" rel="noreferrer" aria-label="Chat with Salt & Fade on WhatsApp"><WhatsAppIcon /></a></div></div>
    <FooterLinks title="Explore"><Link to="/products?sort=latest">New arrivals</Link><Link to="/products">All graphic tees</Link><Link to="/products?stock=available">Available now</Link><Link to="/about">Our island story</Link></FooterLinks>
    <FooterLinks title="Customer care"><Link to="/returns">Returns & exchanges</Link><Link to="/profile">My account & orders</Link><Link to="/cart">Shopping bag</Link><a href={whatsappLink()} target="_blank" rel="noreferrer">Contact us <ArrowUpRight size={13} /></a></FooterLinks>
    <div className="coastal-footer-community"><span className="store-kicker">THE ISLAND NEVER CLOCKS OUT</span><h3>Stay in the sunshine.</h3><p>Follow the coast, the graphics, and the days in between.</p><a className="coastal-footer-follow" href="https://www.instagram.com/salt_and_fade" target="_blank" rel="noreferrer">Follow @salt_and_fade <ArrowUpRight size={17} /></a></div></div>
    <div className="coastal-footer-bottom"><span>&copy; {new Date().getFullYear()} Salt & Fade. All rights reserved.</span><span>FROM SRI LANKA, WITH SUNSHINE.</span><span>LKR / SRI LANKA</span></div>
  </footer>;
}
