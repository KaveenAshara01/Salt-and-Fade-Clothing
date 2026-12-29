import { useState } from 'react';
import { Pause, Play } from 'lucide-react';
import './customer-stories.css';

const stories = Array.from({ length: 18 }, (_, index) => `/images/customer%20stories/${index + 1}.png`);

export default function CustomerStories() {
  const [paused, setPaused] = useState(false);

  return (
    <section className="customer-stories" aria-labelledby="customer-stories-heading">
      <div className="customer-stories-heading">
        <div>
          <span className="eyebrow">SALT &amp; FADE / OUR COMMUNITY</span>
          <h2 id="customer-stories-heading">Worn by the fam.</h2>
          <p>A little island spirit, wherever you are.</p>
        </div>
        <button className="customer-stories-toggle" type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play customer stories' : 'Pause customer stories'}>
          {paused ? <Play size={16} /> : <Pause size={16} />}
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
      </div>
      <div className={`customer-stories-window${paused ? ' is-paused' : ''}`} tabIndex={0} aria-label="Customer stories gallery">
        <div className="customer-stories-track">
          {[0, 1].map(copy => (
            <div className="customer-stories-group" key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
              {stories.map((src, index) => <img key={src} src={src} alt={copy === 0 ? `Salt & Fade community story ${index + 1}` : ''} loading="lazy" decoding="async" />)}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
