import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

export default function IslandMarquee() {
  const [paused, setPaused] = useState(false);
  return <div className={`island-marquee${paused ? ' is-paused' : ''}`} aria-label="Stay salty. Live colourfully. Island made. Salt & Fade."><div aria-hidden="true">{[0, 1].map(group => <span className="island-marquee-group" key={group}>{['STAY SALTY', 'LIVE COLOURFULLY', 'ISLAND MADE', 'SALT & FADE'].map(text => <span key={text}>{text}<i>✦</i></span>)}</span>)}</div><button type="button" aria-label={paused ? 'Play island marquee' : 'Pause island marquee'} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={12} /> : <Pause size={12} />}</button></div>;
}
