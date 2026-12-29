import EditorialBanner, { EditorialPicture } from '../components/EditorialBanner';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import './about-story.css';

const AboutScreen = () => (
  <div className="sun-about about-story-page">
    <EditorialBanner
      campaign="beach"
      eyebrow="SALT & FADE / OUR STORY"
      title={<>THE SPIRIT OF<br />SRI LANKAN<br />ISLAND LIFE.</>}
      primary
    />
    <section className="about-story-content" aria-labelledby="our-story-heading">
      <div className="about-story-copy">
        <span className="eyebrow">SALT &amp; FADE / EST. 2025</span>
        <h2 id="our-story-heading">Our story.</h2>
        <p>Salt &amp; Fade was born in Sri Lanka in 2025 with a simple dream - to bring the spirit of island life into everyday streetwear.</p>
        <p>Our journey began with <strong>SUNBURNT DAYS – DROP 001</strong>, featuring three original designs inspired by sun-soaked days and coastal living. We later introduced <strong>ISLAND SURF CLUB</strong>, inspired by the Southern Coast and its vibrant surf season.</p>
        <p>Today, Salt &amp; Fade is growing as an independent Sri Lankan clothing brand, celebrating the island's culture, lifestyle, coastal communities, and unique identity through original designs.</p>
        <p>We primarily connect with our customers through online platforms, sharing our creations with people both in Sri Lanka and beyond. We've also received growing interest from international travellers who want to take a little piece of Sri Lanka home with them. While international delivery and logistics remain a challenge, it's something we hope to make easier as we grow.</p>
        <p>From three designs to a growing island-inspired identity, every collection is another chapter in our journey.</p>
        <p>We're not just creating clothes. We're sharing a feeling, a culture, and a little piece of our island with the world.</p>
        <Link className="sun-button about-story-link" to="/products">Explore our collections <ArrowUpRight size={18} /></Link>
      </div>
      <div className="about-story-image"><EditorialPicture campaign="coconut" portrait /></div>
    </section>
    <section className="about-story-signoff" aria-label="The Salt and Fade spirit">
      <span className="eyebrow">THE SALT &amp; FADE WAY</span>
      <h2>BORN FROM THE RHYTHM OF ISLAND LIFE.<br />MADE FOR SUN, SALT &amp; SLOW DAYS.</h2>
      <p>CLEAN. CHILL. ORIGINAL.</p>
    </section>
  </div>
);

export default AboutScreen;
