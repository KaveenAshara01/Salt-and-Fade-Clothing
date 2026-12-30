import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import axios from 'axios';
import { EditorialPicture } from '../components/EditorialBanner';
import CampaignSlideshow from '../components/CampaignSlideshow';
import useStorefrontMotion from '../hooks/useStorefrontMotion';
import useSectionScroll from '../hooks/useSectionScroll';
import IslandMarquee from '../components/IslandMarquee';
import CustomerStories from '../components/CustomerStories';
import CustomerReviews from '../components/CustomerReviews';
import CollectionCarousel from '../components/CollectionCarousel';
import ProductCarousel, { ProductCard } from '../components/ProductCarousel';
import '../home-campaigns.css';

const HomeScreen = () => {
  const motionRoot = useRef(null);
  useStorefrontMotion(motionRoot);
  useSectionScroll(motionRoot);
  const [products, setProducts] = useState([]);
  const [collections, setCollections] = useState([]);
  const [status, setStatus] = useState('loading');
  const location = useLocation();
  const collectionId = new URLSearchParams(location.search).get('collection');
  useEffect(() => {
    let active = true;
    setStatus('loading');
    axios.get(`/api/products?sort=latest${collectionId ? `&collection=${encodeURIComponent(collectionId)}` : ''}`)
      .then(({ data }) => { if (active) { if (!Array.isArray(data)) throw new Error('Unexpected products response'); setProducts(data); setStatus('ready'); } })
      .catch(() => { if (active) setStatus('error'); });
    axios.get('/api/collections').then(({ data }) => { if (active) setCollections(Array.isArray(data) ? data : []); }).catch(() => {});
    return () => { active = false; };
  }, [collectionId]);
  const latestProducts = products.filter(product => !product.isPreorder).sort((a, b) => (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0)).slice(0, 12);
  if (collectionId) return <div className="editorial-store"><section className="sun-products container"><div className="sun-section-heading"><div><span className="eyebrow">SALT & FADE / T-SHIRTS</span><h1>{collections.find(collection => collection._id === collectionId)?.name || 'The collection'}</h1></div><Link className="text-link" to="/products">Shop all <ArrowUpRight size={18} /></Link></div>{status === 'loading' ? <p role="status">Loading tees...</p> : status === 'error' ? <p role="alert">We could not load these tees. Please refresh to try again.</p> : !products.length ? <p>No tees in this collection just yet.</p> : <div className="sun-product-grid">{products.map(product => <ProductCard key={product._id} product={product} />)}</div>}</section></div>;
  return <div ref={motionRoot} className="sunshine-home editorial-store campaign-home street-home">
    <CampaignSlideshow />
    {(status === 'loading' || products.some(product => product.isPreorder)) && <ProductCarousel title="Preorder the next drop" eyebrow="COMING SOON / PREORDER" products={products.filter(product => product.isPreorder)} status={status} to="/products?type=preorder" />}
    <ProductCarousel title="Just landed this season" products={latestProducts.slice(0, 10)} status={status} mobileShopAllAtEnd />
    <section className="street-image-campaign" aria-label="Go your own way"><EditorialPicture campaign="coast" /><div className="street-image-campaign-copy"><span className="store-kicker">SALT & FADE / NO SET ROUTE</span><h2>Go your<br /><em>own way.</em></h2><Link className="sun-button" to="/products">Find your graphic <ArrowUpRight size={17} /></Link></div></section>
    {collections.length > 0 && <CollectionCarousel collections={collections} />}
    <IslandMarquee />
    <section className="street-about" aria-labelledby="home-story-title"><div className="street-about-photos"><EditorialPicture campaign="market" portrait /><EditorialPicture campaign="sunshine" portrait /></div><div className="street-about-copy"><span className="store-kicker">OUR STORY / BORN IN SRI LANKA</span><h2 id="home-story-title">Born from the rhythm<br />of island life.</h2><p>Salt &amp; Fade began in Sri Lanka in 2025 with a simple dream: to bring the spirit of island life into everyday streetwear.</p><p>From our first three designs to a growing island-inspired identity, every collection is another chapter in our story.</p><Link className="sun-button" to="/about">Discover our story <ArrowUpRight size={17} /></Link></div></section>
    <IslandMarquee />
    <CustomerStories />
    <CustomerReviews />
  </div>;
};
export default HomeScreen;
