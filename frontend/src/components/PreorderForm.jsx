import { useRef, useState } from 'react';
import axios from 'axios';
import { useUser } from '../context/UserContext';
import { launchPayablePayment } from '../screens/CheckoutScreen';

const sizes = ['S', 'M', 'L', 'XL'];
const money = amount => `Rs. ${amount.toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PreorderForm({ product }) {
  const { userInfo } = useUser();
  const [quantities, setQuantities] = useState({ S: 0, M: 0, L: 0, XL: 0 });
  const [address, setAddress] = useState({ firstName: '', lastName: '', email: '', phoneNumber: '', address: '', city: '', postalCode: '' });
  const [remaining, setRemaining] = useState(Math.max(0, product.preorderLimit - product.preorderReserved));
  const [busy, setBusy] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const [confirmedTotal, setConfirmedTotal] = useState(null);
  const [confirmedPricing, setConfirmedPricing] = useState(null);
  const request = useRef(null);
  const qty = sizes.reduce((sum, size) => sum + quantities[size], 0);
  const unitCents = Math.round(product.price * 100);
  const feeCents = Math.round(unitCents * product.preorderHandlingPercent / 100);
  const subtotal = unitCents * qty / 100;
  const handling = feeCents * qty / 100;
  const shipping = qty ? subtotal >= 9000 ? 0 : qty >= 3 ? 550 : 450 : 0;

  const submit = async event => {
    event.preventDefault();
    if (!qty || qty > remaining) { setError('Select a quantity within the remaining preorder limit.'); return; }
    setBusy(true); setError('');
    if (!request.current) request.current = { productId: product._id, quantities, shippingAddress: { ...address, country: 'Sri Lanka' }, requestId: crypto.randomUUID() };
    setLocked(true);
    try {
      const headers = userInfo?.token ? { Authorization: `Bearer ${userInfo.token}` } : {};
      const { data } = await axios.post('/api/payment/preorder', request.current, { headers });
      sessionStorage.setItem('pendingOrderId', data.orderId);
      const serverTotal = Number(data.paymentParams.amount);
      if (confirmedTotal === null && Math.round(serverTotal * 100) !== Math.round((subtotal + handling + shipping) * 100)) {
        setConfirmedTotal(serverTotal);
        setConfirmedPricing(data.pricing);
        setError('The price changed. Review the confirmed total and select Retry payment to continue.');
        return;
      }
      const result = await launchPayablePayment(data.paymentParams, import.meta.env.VITE_PAYABLE_ENV === 'sandbox');
      if (!result.success) throw new Error(result.error);
    } catch (err) {
      if (err.response && [400, 409].includes(err.response.status)) {
        request.current = null; setLocked(false);
        try { const { data } = await axios.get(`/api/products/${product._id}`); setRemaining(Math.max(0, data.preorderLimit - data.preorderReserved)); } catch { /* Keep last known value. */ }
      }
      setError(err.response?.data?.message || err.message || 'Unable to start payment. Please retry.');
    } finally { setBusy(false); }
  };

  return <form className="pdp-selection" onSubmit={submit}>
    <h2>Preorder this item</h2>
    <p role="status">{remaining} items available to preorder. Availability is confirmed when you continue to payment.</p>
    <p>Handling fee: {product.preorderHandlingPercent}% ({money(feeCents / 100)} per item). Preorders are placed separately and paid by card.</p>
    <fieldset disabled={locked || busy} style={{ border: 0, padding: 0 }}><legend>Quantity by size</legend>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>{sizes.map(size => <label key={size}>{size}<input className="input-field" type="number" min="0" max={remaining} step="1" value={quantities[size]} onChange={e => setQuantities({ ...quantities, [size]: Number(e.target.value) })} /></label>)}</div>
      <h3>Delivery details</h3>
      {Object.entries({ firstName: 'First name', lastName: 'Last name', email: 'Email', phoneNumber: 'Phone', address: 'Address', city: 'City', postalCode: 'Postal code (optional)' }).map(([key, label]) => <label key={key} style={{ display: 'block', marginTop: 10 }}>{label}<input className="input-field" type={key === 'email' ? 'email' : 'text'} required={key !== 'postalCode'} value={address[key]} onChange={e => setAddress({ ...address, [key]: e.target.value })} /></label>)}
    </fieldset>
    <p>Items: {money(confirmedPricing?.itemsPrice ?? subtotal)}<br />Handling: {money(confirmedPricing?.handlingFee ?? handling)}<br />Delivery: {money(confirmedPricing?.shippingPrice ?? shipping)}<br /><strong>{confirmedTotal === null ? 'Total' : 'Confirmed total'}: {money(confirmedTotal ?? (subtotal + handling + shipping))}</strong></p>
    <p>Promo codes and card discounts do not apply to preorders. Final price is confirmed by the server.</p>
    {error && <p role="alert">{error}</p>}
    {locked && <p>Your request is reserved. Retry payment with the same details if needed.</p>}
    <button className="pdp-add" type="submit" disabled={busy || !qty || (!locked && qty > remaining)}>{busy ? 'Preparing payment…' : locked ? 'Retry payment' : 'Continue to payment'}</button>
  </form>;
}
