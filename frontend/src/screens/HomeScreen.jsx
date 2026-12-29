import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import axios from 'axios';
import CampaignBanner from '../components/CampaignBanner';
import { EditorialPicture } from '../components/EditorialBanner';
import CampaignSlideshow from '../components/CampaignSlideshow';
import useStorefrontMotion from '../hooks/useStorefrontMotion';
import useSectionScroll from '../hooks/useSectionScroll';
import FeaturedPieces from '../components/FeaturedPieces';
import IslandMarquee from '../components/IslandMarquee';
import StoreQuestions from '../components/StoreQuestions';
import CustomerStories from '../components/CustomerStories';
import CustomerReviews from '../components/CustomerReviews';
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
  const collectionLink = pattern => {
    const collection = collections.find(item => pattern.test(item.name));
    return collection ? `/products?collection=${collection._id}&sort=latest` : '/products?sort=latest';
  };
  const islandMade = products.filter(product => /island made|island state/i.test(product.name));
  if (collectionId) return <div className="editorial-store"><section className="sun-products container"><div className="sun-section-heading"><div><span className="eyebrow">SALT & FADE / T-SHIRTS</span><h1>{collections.find(collection => collection._id === collectionId)?.name || 'The collection'}</h1></div><Link className="text-link" to="/products">Shop all <ArrowUpRight size={18} /></Link></div>{status === 'loading' ? <p role="status">Loading tees...</p> : status === 'error' ? <p role="alert">We could not load these tees. Please refresh to try again.</p> : !products.length ? <p>No tees in this collection just yet.</p> : <div className="sun-product-grid">{products.map(product => <ProductCard key={product._id} product={product} />)}</div>}</section></div>;
  return <div ref={motionRoot} className="sunshine-home editorial-store campaign-home street-home">
    <CampaignSlideshow />
    {(status === 'loading' || products.some(product => product.isPreorder)) && <ProductCarousel title="Preorder the next drop" eyebrow="COMING SOON / PREORDER" products={products.filter(product => product.isPreorder)} status={status} to="/products?type=preorder" />}
    <ProductCarousel title="Just landed this season" products={latestProducts} status={status} />
    <FeaturedPieces products={latestProducts} status={status} />
    <section className="street-image-campaign" aria-label="Go your own way"><EditorialPicture campaign="coast" /><div className="street-image-campaign-copy"><span className="store-kicker">SALT & FADE / NO SET ROUTE</span><h2>Go your<br /><em>own way.</em></h2><Link className="sun-button" to="/products">Find your graphic <ArrowUpRight size={17} /></Link></div></section>
    {collections.length > 0 && <section className="street-collections" aria-labelledby="street-collections-title"><div><p>ORIGINAL GRAPHICS. A LITTLE ISLAND SOUL.</p><h2 id="street-collections-title">Our collections</h2></div><nav className="street-collection-grid" aria-label="Shop collections">{collections.slice(0, 4).map(collection => <Link key={collection._id} to={`/products?collection=${collection._id}&sort=latest`}><img src={collection.image || '/images/campaigns/tennis-mobile.jpg'} alt={collection.name} loading="lazy" /><span><small>ORIGINAL ISLAND GRAPHICS</small><strong>{collection.name}</strong></span></Link>)}</nav><Link className="store-underlined-link" to="/products">Explore all tees <ArrowUpRight size={16} /></Link></section>}
    <IslandMarquee />
    <section className="street-promotions" aria-label="Find your island style"><Link to={collectionLink(/island made|state of mind/i)}><EditorialPicture campaign="frame" portrait /><div><span className="store-kicker">YOUR OWN POINT OF VIEW</span><h2>Frame your<br />own story.</h2><p>Easy days. Original graphics. Your own way.</p><span className="sun-button">Find your tee</span></div></Link><Link to={collectionLink(/east/i)}><EditorialPicture campaign="beach" portrait /><div><span className="store-kicker">SALT IN THE AIR</span><h2>Chase the<br />good days.</h2><p>Take a little island wherever you go.</p><span className="sun-button">Explore the collection</span></div></Link></section>
    <IslandMarquee />
    <ProductCarousel title="Find your island rotation" products={islandMade.length ? islandMade : products.slice(0, 8)} status={status} />
    <CampaignBanner name="volleyball" desktop="/images/campaigns/volleyball-desktop.jpg" mobile="/images/campaigns/volleyball-mobile.jpg" alt="Play Outside - Salt & Fade beach volleyball campaign" title="Play outside" cta="Shop the collection" artwork />
    <section className="street-about"><div className="street-about-photos"><EditorialPicture campaign="market" portrait /><EditorialPicture campaign="sunshine" portrait /></div><div className="street-about-copy"><span className="store-kicker">ISLAND ESSENTIALS</span><h2>Original graphics.<br />An everyday escape.</h2><p>Salt & Fade is independent island wear from Sri Lanka. Our graphic tees take inspiration from the coast and the everyday.</p><p>From slow afternoons to days outside, find the graphics that feel like you.</p><Link className="sun-button" to="/about">Meet Salt & Fade <ArrowUpRight size={17} /></Link></div></section>
    <CustomerStories />
    <CustomerReviews />
    <StoreQuestions />
  </div>;
};
export default HomeScreen;
