import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

const message = 'COMPLIMENTARY DELIVERY ON ORDERS OF RS. 9,000 AND ABOVE';

export default function DeliveryTicker() {
  const [paused, setPaused] = useState(false);
  return <div className={`sun-announcement delivery-ticker${paused ? ' is-paused' : ''}`}>
    <span className="delivery-accessible-copy">{message}</span>
    <div className="delivery-ticker-viewport" aria-hidden="true"><div className="delivery-ticker-track">
      {[0, 1].map(group => <div className="delivery-ticker-group" key={group}>{[0, 1, 2].map(item => <span key={item}>{message}<i /></span>)}</div>)}
    </div></div>
    <span className="delivery-static-copy" aria-hidden="true">{message}</span>
    <button className="delivery-ticker-toggle" type="button" aria-label={paused ? 'Play delivery announcement' : 'Pause delivery announcement'} aria-pressed={paused} onClick={() => setPaused(value => !value)}>{paused ? <Play size={12} /> : <Pause size={12} />}</button>
  </div>;
}
