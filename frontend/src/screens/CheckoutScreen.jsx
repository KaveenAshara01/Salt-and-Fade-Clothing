import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useUser } from '../context/UserContext';
import { CreditCard, Info, Lock, ArrowLeft, Banknote, CheckCircle, Tag, X } from 'lucide-react';
import Loader from '../components/Loader';
import axios from 'axios';
import LoginModal from '../components/LoginModal';
import ReactPixel from 'react-facebook-pixel';

// ── Direct PAYable API caller (bypasses the npm package so we control refererUrl)
// The npm package auto-sets refererUrl from window.location.href which is http on localhost
export const launchPayablePayment = async (paymentParams, isTestMode = true) => {
  const env = isTestMode ? 'sandbox' : 'pro';
  const baseUrl = isTestMode
    ? 'https://sandboxipgpayment.payable.lk'  // correct: no dot between sandboxipg and payment
    : 'https://ipgpayment.payable.lk';

  const body = {
    ...paymentParams,
    statusReturnUrl: `${baseUrl}/ipg/${env}/status-view`,
    integrationType: 'JSDK',
    integrationVersion: '4.1.4',
    isSameShippingAddress: '1',
    billingAddressPostcodeZip: paymentParams.billingAddressPostcodeZip || '0000',
    // refererUrl already set by backend (FRONTEND_URL env var — must be https in production)
  };

  if (body.notifyUrl) {
    body.webhookUrl = body.notifyUrl;
    delete body.notifyUrl;
  } else {
    body.webhookUrl = '';
  }

  const response = await fetch(`${baseUrl}/ipg/${env}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await response.json();

  if (data.paymentPage) {
    window.location.href = data.paymentPage; // Redirect browser to PAYable hosted page
    return { success: true };
  }

  // Return error details for debugging
  console.error('PAYable initiation failed:', data);
  const errMsg =
    data.errors
      ? Object.values(data.errors).flat().join(' | ')
      : data.error?.message || 'Payment gateway error. Please try again.';
  return { success: false, error: errMsg };
};

const CheckoutScreen = () => {
  const { cartItems, itemsPrice, handlingFee, shippingPrice, totalPrice, clearCart } = useCart();
  const hasPreorder = cartItems.some(item => item.isPreorder);
  const { userInfo, login } = useUser();
  const navigate = useNavigate();

  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    firstName: userInfo?.name.split(' ')[0] || '',
    lastName: userInfo?.name.split(' ')[1] || '',
    email: userInfo?.email || '',
    phoneNumber: userInfo?.phone || '',
    phoneNumber2: '',
    address: '',
    city: '',
    postalCode: '',
    paymentMethod: 'Card Payment',
  });

  const [showCODModal, setShowCODModal] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState(null);

  // Promo Code State
  const [promoCodeInput, setPromoCodeInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState(null);
  const [promoSuccess, setPromoSuccess] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await axios.get('/api/settings');
        setSettings(data);
      } catch (err) {
        console.error('Error fetching settings:', err);
      }
    };
    fetchSettings();
  }, []);

  // Promo discount calculation
  const promoDiscount = appliedCoupon && appliedCoupon.percentage > 0
    ? Math.round((itemsPrice * appliedCoupon.percentage) / 100)
    : 0;

  // Card payment discount calculation
  const cardDiscountPercent = (settings?.cardPaymentDiscount?.isActive && Number(settings.cardPaymentDiscount.percentage) > 0) 
    ? Number(settings.cardPaymentDiscount.percentage) 
    : 0;
  
  const isOfferActive = () => {
    if (!settings?.cardPaymentDiscount?.isActive) return false;
    if (!cardDiscountPercent || cardDiscountPercent <= 0) return false;
    const { activeFrom, activeUntil } = settings.cardPaymentDiscount;
    const now = new Date();
    if (activeFrom && now < new Date(activeFrom)) return false;
    if (activeUntil && now > new Date(activeUntil)) return false;
    return true;
  };

  const eligibleForCardDiscount = Math.max(0, itemsPrice - promoDiscount);
  const cardDiscountAmount = (formData.paymentMethod === 'Card Payment' && isOfferActive()) 
    ? Math.round((eligibleForCardDiscount * cardDiscountPercent) / 100) 
    : 0;

  const totalDiscountAmount = promoDiscount + cardDiscountAmount;
  const finalTotal = Math.max(0, totalPrice - totalDiscountAmount);

  const handleApplyPromo = async (e) => {
    if (e) e.preventDefault();
    setPromoError(null);
    setPromoSuccess(null);

    const cleanCode = promoCodeInput.trim().toUpperCase();
    if (!cleanCode) {
      setPromoError('Please enter a promo code.');
      return;
    }

    try {
      setPromoLoading(true);
      const { data } = await axios.post('/api/coupons/validate', { code: cleanCode });
      if (data && data.valid) {
        setAppliedCoupon({ code: data.code, percentage: data.percentage });
        setPromoSuccess(`Promo code "${data.code}" applied! ${data.percentage}% discount.`);
        setPromoCodeInput('');
      }
    } catch (err) {
      setPromoError(err.response?.data?.message || 'Invalid or inactive promo code.');
      setAppliedCoupon(null);
    } finally {
      setPromoLoading(false);
    }
  };

  const handleRemovePromo = () => {
    setAppliedCoupon(null);
    setPromoSuccess(null);
    setPromoError(null);
    setPromoCodeInput('');
  };

  useEffect(() => {
    if (cartItems.length === 0) {
      navigate('/cart');
    } else {
      // Track InitiateCheckout event
      ReactPixel.track('InitiateCheckout', {
        value: totalPrice,
        currency: 'LKR',
        content_ids: cartItems.map(item => item.product),
        num_items: cartItems.reduce((acc, item) => acc + item.qty, 0)
      });
    }
  }, [cartItems, navigate, totalPrice]);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const onLoginSuccess = (data) => {
    login(data);
    setFormData((prev) => ({
      ...prev,
      firstName: data.name.split(' ')[0] || prev.firstName,
      lastName: data.name.split(' ')[1] || prev.lastName,
      email: data.email || prev.email,
    }));
  };

  // ── Card payment handler (PAYable IPG) ────────────────────────────────────
  const submitCardPayment = async () => {
    const config = { headers: { 'Content-Type': 'application/json' } };
    if (userInfo?.token) config.headers.Authorization = `Bearer ${userInfo.token}`;

    const shippingAddress = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      email: formData.email,
      phoneNumber: formData.phoneNumber,
      phoneNumber2: formData.phoneNumber2,
      address: formData.address,
      city: formData.city,
      postalCode: formData.postalCode,
      country: 'Sri Lanka',
    };

    if (hasPreorder) {
      const result = await submitPreorderCart('Card Payment', shippingAddress, config);
      sessionStorage.setItem('pendingOrderId', result.orderId);
      const payment = await launchPayablePayment(result.paymentParams, import.meta.env.VITE_PAYABLE_ENV === 'sandbox');
      if (!payment.success) throw new Error(payment.error || 'Payment gateway error. Please try again.');
      return;
    }

    // Step 1: Call backend to create pending order + get signed payment params
    const { data } = await axios.post(
      '/api/payment/initiate',
      {
        orderItems: cartItems,
        shippingAddress,
        itemsPrice,
        shippingPrice,
        totalPrice,
        promoCode: appliedCoupon ? appliedCoupon.code : undefined,
      },
      config
    );

    const { orderId, paymentParams } = data;

    // Step 2: Store orderId in sessionStorage so the return page can confirm it
    sessionStorage.setItem('pendingOrderId', orderId);

    // Step 3: Launch PAYable via direct fetch (bypasses npm package refererUrl issue)
    // Check if we are in test mode from Vite env, default to false (production) if not set
    const isTestMode = import.meta.env.VITE_PAYABLE_ENV === 'sandbox';
    const result = await launchPayablePayment(paymentParams, isTestMode);

    // If payablePayment returns (e.g. error before redirect)
    if (result && !result.success) {
      throw new Error(result.error || 'Payment gateway error. Please try again.');
    }

    // If we reach here the browser should already be redirecting to PAYable
    // Cart will be cleared on the return page upon successful payment confirmation.
  };

  const submitCODPayment = async () => {
    const config = { headers: { 'Content-Type': 'application/json' } };
    if (userInfo?.token) config.headers.Authorization = `Bearer ${userInfo.token}`;

    const orderData = {
      orderItems: cartItems,
      shippingAddress: {
        firstName: formData.firstName,
        lastName: formData.lastName,
        email: formData.email,
        phoneNumber: formData.phoneNumber,
        phoneNumber2: formData.phoneNumber2,
        address: formData.address,
        city: formData.city,
        postalCode: formData.postalCode,
        country: 'Sri Lanka',
      },
      paymentMethod: 'Cash on Delivery',
      itemsPrice,
      shippingPrice,
      totalPrice,
      promoCode: appliedCoupon ? appliedCoupon.code : undefined,
    };

    if (hasPreorder) {
      const result = await submitPreorderCart('Cash on Delivery', orderData.shippingAddress, config);
      sessionStorage.setItem('pendingOrderId', result.orderId);
      sessionStorage.removeItem('preorderCartRequest');
      clearCart();
      navigate('/payment/return');
      return;
    }
    const { data } = await axios.post('/api/orders', orderData, config);
    sessionStorage.setItem('pendingOrderId', data._id);
    
    // Clear cart and navigate
    clearCart();
    navigate('/payment/return');
  };

  const submitPreorderCart = async (paymentMethod, shippingAddress, config) => {
    const payload = { cartItems: cartItems.map(({ product, size, qty }) => ({ product, size, qty })), shippingAddress, paymentMethod, promoCode: appliedCoupon?.code, expectedTotal: finalTotal };
    const signature = JSON.stringify(payload);
    const previous = JSON.parse(sessionStorage.getItem('preorderCartRequest') || 'null');
    if (previous && previous.signature !== signature) throw new Error('A previous checkout may still be processing. Restore its details or contact support before creating another order.');
    const requestId = previous?.requestId || crypto.randomUUID();
    try {
      if (!previous) await axios.post('/api/orders/quote', { cartItems });
      sessionStorage.setItem('preorderCartRequest', JSON.stringify({ signature, requestId }));
      const { data } = await axios.post('/api/payment/cart-order', { ...payload, requestId }, config);
      return data;
    } catch (err) {
      if ([400, 409].includes(err.response?.status)) sessionStorage.removeItem('preorderCartRequest');
      throw err;
    }
  };

  // ── Unified submit handler ────────────────────────────────────────────────
  const submitHandler = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      if (formData.paymentMethod === 'Card Payment') {
        await submitCardPayment();
      } else {
        setShowCODModal(true);
        setLoading(false); // Stop loading while modal is open
      }
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Something went wrong. Please try again.'
      );
      window.scrollTo(0, 0);
      setLoading(false);
    }
  };

  const confirmCODOrder = async () => {
    setLoading(true);
    setShowCODModal(false);
    try {
      await submitCODPayment();
    } catch (err) {
      setError(
        err.response?.data?.message || err.message || 'Something went wrong. Please try again.'
      );
      window.scrollTo(0, 0);
      setLoading(false);
    }
  };

  return (
    <div className="container" style={{ padding: '48px var(--container-padding) 60px', minHeight: '80vh' }}>
      <Link to="/cart" className="flex-center" style={{ gap: '0.5rem', width: 'fit-content', marginBottom: '2rem', color: 'var(--color-text)', opacity: 0.7 }}>
        <ArrowLeft size={18} /> Back to Cart
      </Link>

      <div className="checkout-grid">
        
        {/* Form Column */}
        <form onSubmit={submitHandler} style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          
          {/* Section: Shipping Info */}
          <section>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem' }}>
              <h2 className="title-small" style={{ fontSize: '1.5rem' }}>1. Shipping Details</h2>
              {!userInfo && (
                <button type="button" onClick={() => setIsLoginModalOpen(true)} style={{ color: 'var(--color-accent)', fontWeight: 600, background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>
                   Already have an account? Sign In
                </button>
              )}
            </div>

            {!userInfo && (
               <div style={{ backgroundColor: '#f5f5f5', padding: '1.25rem', borderRadius: 'var(--radius-sm)', marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'center', color: 'var(--color-text)', border: '1px solid var(--color-border)' }}>
                  <Info size={20} />
                  <p style={{ fontSize: '0.9rem', lineHeight: '1.5' }}>
                    <strong>Quick Tip:</strong> Log in to your account <button type="button" onClick={() => setIsLoginModalOpen(true)} style={{ background: 'none', border: 'none', color: 'var(--color-text)', fontWeight: 700, cursor: 'pointer', textDecoration: 'underline', padding: 0 }}>here</button> to track your order status in real-time.
                  </p>
               </div>
            )}

            {error && (
              <div style={{ 
                backgroundColor: '#fff0f0', 
                color: '#d32f2f', 
                padding: '1.25rem', 
                borderRadius: '8px', 
                marginBottom: '2rem', 
                borderLeft: '4px solid #d32f2f',
                display: 'flex',
                alignItems: 'center',
                gap: '0.75rem',
                fontWeight: 500,
                boxShadow: '0 2px 8px rgba(211, 47, 47, 0.1)'
              }}>
                <Info size={24} style={{ color: '#d32f2f', minWidth: '24px' }} />
                <span>{error}</span>
              </div>
            )}

            <div className="form-grid-2">
               <input type="text" name="firstName" placeholder="First Name *" className="input-field" required value={formData.firstName} onChange={handleInputChange} />
               <input type="text" name="lastName" placeholder="Last Name *" className="input-field" required value={formData.lastName} onChange={handleInputChange} />
               <input type="email" name="email" placeholder="Email Address *" className="input-field" style={{ gridColumn: 'span 2' }} required value={formData.email} onChange={handleInputChange} />
               <input type="tel" name="phoneNumber" placeholder="Phone Number 1 (Required) *" className="input-field" required value={formData.phoneNumber} onChange={handleInputChange} />
               <input type="tel" name="phoneNumber2" placeholder="Phone Number 2 (Optional)" className="input-field" value={formData.phoneNumber2} onChange={handleInputChange} />
               <input type="text" name="address" placeholder="Residential Address *" className="input-field" style={{ gridColumn: 'span 2' }} required value={formData.address} onChange={handleInputChange} />
               <input type="text" name="city" placeholder="City *" className="input-field" required value={formData.city} onChange={handleInputChange} />
               <input type="text" name="postalCode" placeholder="Postal / Zip Code" className="input-field" value={formData.postalCode} onChange={handleInputChange} />
            </div>
          </section>

          {/* Section: Payment Method */}
          <section>
            <h2 className="title-small" style={{ fontSize: '1.5rem', marginBottom: '2rem' }}>2. Payment Method</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <label style={{ 
                 padding: '1.5rem', 
                 borderRadius: 'var(--radius-sm)', 
                 border: `2px solid ${formData.paymentMethod === 'Card Payment' ? 'var(--color-primary)' : 'var(--color-border)'}`, 
                 display: 'flex', 
                 alignItems: 'center', 
                 gap: '1rem', 
                 cursor: 'pointer',
                 backgroundColor: formData.paymentMethod === 'Card Payment' ? '#fdfdfd' : 'transparent',
                 transition: 'all 0.2s'
               }}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="Card Payment" 
                    checked={formData.paymentMethod === 'Card Payment'} 
                    onChange={handleInputChange}
                    style={{ width: '18px', height: '18px' }} 
                  />
                  <CreditCard size={24} style={{ color: formData.paymentMethod === 'Card Payment' ? 'var(--color-primary)' : 'var(--color-text-light)' }} />
                  <div style={{ flex: 1 }}>
                     <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <h4 style={{ fontWeight: 600 }}>Credit / Debit Card</h4>
                        {isOfferActive() && (
                          <span style={{ 
                            backgroundColor: 'var(--color-primary)', 
                            color: 'white', 
                            padding: '4px 10px', 
                            borderRadius: '20px', 
                            fontSize: '0.7rem', 
                            fontWeight: 800,
                            letterSpacing: '0.5px',
                            boxShadow: '0 4px 10px rgba(0,0,0,0.1)'
                          }}>
                            {cardDiscountPercent}% OFF
                          </span>
                        )}
                     </div>
                     <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>Securely pay via PAYable — Visa, Mastercard, Amex, Diners & Discover</p>
                  </div>
               </label>

               <label style={{ 
                 padding: '1.5rem', 
                 borderRadius: 'var(--radius-sm)', 
                 border: `2px solid ${formData.paymentMethod === 'Cash on Delivery' ? 'var(--color-primary)' : 'var(--color-border)'}`, 
                 display: 'flex', 
                 alignItems: 'center', 
                 gap: '1rem', 
                 cursor: 'pointer',
                 backgroundColor: formData.paymentMethod === 'Cash on Delivery' ? '#fdfdfd' : 'transparent',
                 transition: 'all 0.2s'
               }}>
                  <input 
                    type="radio" 
                    name="paymentMethod" 
                    value="Cash on Delivery" 
                    checked={formData.paymentMethod === 'Cash on Delivery'} 
                    onChange={handleInputChange}
                    style={{ width: '18px', height: '18px' }} 
                  />
                  <Banknote size={24} style={{ color: formData.paymentMethod === 'Cash on Delivery' ? 'var(--color-primary)' : 'var(--color-text-light)' }} />
                  <div>
                    <h4 style={{ fontWeight: 600 }}>Cash on Delivery (COD)</h4>
                    <p style={{ fontSize: '0.85rem', color: 'var(--color-text-light)' }}>Pay with cash upon receiving your order at your doorstep</p>
                  </div>
               </label>
            </div>
          </section>

          <button type="submit" className="btn btn-primary" disabled={loading} style={{ width: '100%', padding: '20px', fontSize: '1.1rem', gap: '1rem' }}>
            {loading ? <Loader size={20} /> : <Lock size={20} />}
            {loading ? 'Preparing Order...' : formData.paymentMethod === 'Card Payment' ? 'Pay & Place Order' : 'Review & Place Order'}
          </button>
        </form>

        {/* Order Summary Sidebar */}
        <aside className="checkout-sidebar" style={{ position: 'sticky', top: '100px', backgroundColor: '#fafafa', padding: '2.5rem', borderRadius: 'var(--radius-lg)', border: '1px solid #eee' }}>
           <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '2rem' }}>Order Summary</h3>
           <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
              {cartItems.map((item) => (
                <div key={`${item.product}-${item.size}`} style={{ display: 'flex', gap: '1rem' }}>
                   <img src={item.image} alt={item.name} style={{ width: '60px', height: '80px', objectFit: 'cover', borderRadius: '4px' }} />
                   <div style={{ flex: 1 }}>
                     <h5 style={{ fontWeight: 600, fontSize: '0.9rem' }}>{item.name}</h5>
                     <p style={{ fontSize: '0.8rem', color: 'var(--color-text-light)' }}>Size: {item.size} × {item.qty}</p>
                   </div>
                   <p style={{ fontWeight: 600, fontSize: '0.9rem' }}>Rs. {(item.price * item.qty).toLocaleString()}</p>
                </div>
              ))}
           </div>

           {/* Optional Promo Code Box (Rendered only when Promo Code Feature is Active) */}
           {settings?.promoCodeFeature?.isActive && (
             <div style={{ borderTop: '1px solid #ddd', paddingTop: '1.25rem', marginBottom: '1.25rem' }}>
               <p style={{ fontSize: '0.85rem', fontWeight: 700, marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                 <Tag size={16} style={{ color: 'var(--color-primary)' }} />
                 Have a Promo Code?
               </p>

               {appliedCoupon ? (
                 <div
                   style={{
                     display: 'flex',
                     justifyContent: 'space-between',
                     alignItems: 'center',
                     backgroundColor: '#e6f4ea',
                     border: '1px solid #ceead6',
                     padding: '10px 14px',
                     borderRadius: 'var(--radius-sm)',
                     color: '#137333',
                   }}
                 >
                   <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                     <CheckCircle size={18} />
                     <div>
                       <span style={{ fontWeight: 800, letterSpacing: '1px', fontFamily: 'monospace', fontSize: '0.95rem' }}>
                         {appliedCoupon.code}
                       </span>
                       <span style={{ fontSize: '0.8rem', marginLeft: '0.5rem', opacity: 0.9 }}>
                         ({appliedCoupon.percentage}% OFF)
                       </span>
                     </div>
                   </div>

                   <button
                     type="button"
                     onClick={handleRemovePromo}
                     style={{
                       background: 'none',
                       border: 'none',
                       cursor: 'pointer',
                       color: '#c5221f',
                       display: 'flex',
                       alignItems: 'center',
                       gap: '2px',
                       fontSize: '0.8rem',
                       fontWeight: 600,
                       padding: '4px',
                     }}
                     title="Remove promo code"
                   >
                     <X size={16} />
                     <span>Remove</span>
                   </button>
                 </div>
               ) : (
                 <form onSubmit={handleApplyPromo} style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                   <div style={{ flex: 1, minWidth: '150px' }}>
                     <input
                       type="text"
                       placeholder="Enter Promo Code"
                       className="input-field"
                       value={promoCodeInput}
                       onChange={(e) => setPromoCodeInput(e.target.value.toUpperCase())}
                       style={{
                         padding: '10px 14px',
                         fontSize: '0.9rem',
                         textTransform: 'uppercase',
                         fontWeight: 700,
                         letterSpacing: '1px',
                       }}
                     />
                   </div>
                   <button
                     type="submit"
                     disabled={promoLoading || !promoCodeInput.trim()}
                     className="btn btn-primary"
                     style={{
                       padding: '10px 18px',
                       fontSize: '0.85rem',
                       fontWeight: 700,
                       whiteSpace: 'nowrap',
                     }}
                   >
                     {promoLoading ? <Loader size={16} /> : 'Apply'}
                   </button>
                 </form>
               )}

               {promoError && (
                 <p style={{ fontSize: '0.8rem', color: '#c5221f', marginTop: '0.5rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
                   <Info size={14} /> {promoError}
                 </p>
               )}

               {promoSuccess && !appliedCoupon && (
                 <p style={{ fontSize: '0.8rem', color: '#137333', marginTop: '0.5rem', fontWeight: 500 }}>
                   {promoSuccess}
                 </p>
               )}
             </div>
           )}

           <div style={{ borderTop: '1px solid #ddd', paddingTop: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-light)' }}>
                <span>Subtotal</span>
                <span>Rs. {itemsPrice.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-light)' }}>
                <span>Preorder handling</span><span>Rs. {handlingFee.toLocaleString()}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-text-light)' }}>
                <span>Delivery {shippingPrice === 0 && <span style={{ color: 'var(--color-primary)', fontWeight: 700, marginLeft: '0.5rem' }}>(Free)</span>}</span>
                <span>Rs. {shippingPrice.toLocaleString()}</span>
              </div>
              {promoDiscount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600 }}>
                  <span>Promo Discount ({appliedCoupon?.code} - {appliedCoupon?.percentage}%)</span>
                  <span>- Rs. {promoDiscount.toLocaleString()}</span>
                </div>
              )}
              {cardDiscountAmount > 0 && (
                 <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--color-primary)', fontWeight: 600 }}>
                   <span>Card Payment Offer ({cardDiscountPercent}%)</span>
                   <span>- Rs. {cardDiscountAmount.toLocaleString()}</span>
                 </div>
               )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.25rem', fontWeight: 700, marginTop: '1rem', borderTop: '1px solid #ddd', paddingTop: '1.5rem' }}>
                <span>Total</span>
                <span>Rs. {finalTotal.toLocaleString()} LKR</span>
              </div>
           </div>
        </aside>
      </div>

      <LoginModal 
        isOpen={isLoginModalOpen} 
        onClose={() => setIsLoginModalOpen(false)} 
        onSuccess={onLoginSuccess}
      />

      {/* COD Confirmation Modal */}
      {showCODModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 10001, display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.6)', padding: '20px' }}>
          <div className="modal-content" style={{ backgroundColor: 'white', width: '100%', maxWidth: '500px', borderRadius: 'var(--radius-lg)', padding: '2.5rem', position: 'relative', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)' }}>
             <h3 className="title-small" style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
               <CheckCircle size={24} style={{ color: 'var(--color-primary)' }} /> Confirm Your Order
             </h3>
             
             <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', marginBottom: '2rem' }}>
                <div style={{ backgroundColor: '#f9f9f9', padding: '1.5rem', borderRadius: 'var(--radius-sm)' }}>
                   <p style={{ fontSize: '0.8rem', textTransform: 'uppercase', color: '#999', marginBottom: '0.5rem', letterSpacing: '1px' }}>Shipping To</p>
                   <p style={{ fontWeight: 700, fontSize: '1.1rem' }}>{formData.firstName} {formData.lastName}</p>
                   <p style={{ color: 'var(--color-text-light)', marginTop: '0.25rem' }}>{formData.address}, {formData.city}</p>
                   <p style={{ color: 'var(--color-text-light)', fontSize: '0.9rem' }}>{formData.phoneNumber}</p>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0 0.5rem' }}>
                   <span style={{ color: 'var(--color-text-light)' }}>Total Amount</span>
                   <span style={{ fontSize: '1.5rem', fontWeight: 800 }}>Rs. {finalTotal.toLocaleString()}</span>
                </div>

                <div style={{ borderLeft: '4px solid var(--color-primary)', paddingLeft: '1rem', backgroundColor: '#f0f4f2', padding: '1rem', borderRadius: '0 4px 4px 0' }}>
                   <p style={{ fontSize: '0.9rem', color: 'var(--color-primary)', fontWeight: 600 }}>Cash on Delivery Selected</p>
                   <p style={{ fontSize: '0.8rem', color: '#666', marginTop: '0.25rem' }}>Please keep the exact amount ready for the courier.</p>
                </div>
             </div>

             <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="button" onClick={() => setShowCODModal(false)} className="btn btn-outline" style={{ flex: 1 }}>Edit Details</button>
                <button type="button" onClick={confirmCODOrder} className="btn btn-primary" style={{ flex: 1.5 }}>Place Order</button>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutScreen;
