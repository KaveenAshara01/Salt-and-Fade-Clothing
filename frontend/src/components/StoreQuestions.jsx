import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';

export default function StoreQuestions() {
  return <section className="street-questions" aria-labelledby="street-questions-title"><div><h2 id="street-questions-title">We've got your back.<br />Always.</h2><p>Questions about your tee, delivery, or finding your fit? We're here to help.</p><p>Talk to the Salt & Fade team on <a href="https://wa.me/94771070544" target="_blank" rel="noreferrer">WhatsApp</a>.</p><span className="store-kicker">FROM SRI LANKA, WITH SUNSHINE.</span></div><div className="street-question-list">
    <details><summary>How much is delivery?<Plus size={16} /></summary><p>Delivery is complimentary on orders of Rs. 9,000 and above. Below that, delivery is Rs. 450 for one or two items, or Rs. 550 for three or more items.</p></details>
    <details><summary>Can I exchange my tee?<Plus size={16} /></summary><p>Exchanges are accepted within four days of delivery for size issues or manufacturing defects. Items must be unused, with original packaging and proof of purchase. <Link to="/returns">Read the full exchange policy</Link>.</p></details>
    <details><summary>How do I find my size?<Plus size={16} /></summary><p>Open the size guide on the product page before choosing your size. If you need help finding your fit, message our team.</p></details>
    <details><summary>Where do you deliver?<Plus size={16} /></summary><p>We deliver across Sri Lanka. Contact our team about your location or delivery timing before ordering.</p></details>
    <details><summary>How can I check my order?<Plus size={16} /></summary><p>Sign in to <Link to="/profile">your account</Link> to view your orders, or contact us on WhatsApp with your order details.</p></details>
  </div></section>;
}
