const crypto = require('crypto');
const Order = require('../models/Order.js');
const Product = require('../models/Product.js');
const User = require('../models/User.js');
const { sendOrderEmail } = require('./orderController.js');
const jwt = require('jsonwebtoken');
const Settings = require('../models/Settings.js');
const Coupon = require('../models/Coupon.js');
const { calculatePreorder } = require('../utils/preorderPricing.js');
const { calculateCartPricing } = require('../utils/cartPricing.js');

const MERCHANT_KEY = process.env.PAYABLE_MERCHANT_ID;
const MERCHANT_TOKEN = process.env.PAYABLE_MERCHANT_TOKEN;

// ── Helper: compute PAYable checkValue ────────────────────────────────────────
// Formula from PAYable README (line 97):
// UPPERCASE( SHA512[ merchantKey | invoiceId | amount | currencyCode | UPPERCASE( SHA512[ merchantToken ] ) ] )
const computeCheckValue = (invoiceId, amount, currencyCode = 'LKR') => {
  // Step 1: SHA512 of the merchant token, uppercased
  const hashedToken = crypto
    .createHash('sha512')
    .update(MERCHANT_TOKEN)
    .digest('hex')
    .toUpperCase();

  // Step 2: SHA512 of the pipe-joined string, uppercased
  const data = `${MERCHANT_KEY}|${invoiceId}|${amount}|${currencyCode}|${hashedToken}`;
  return crypto
    .createHash('sha512')
    .update(data)
    .digest('hex')
    .toUpperCase();
};

// ── Helper: format amount to exactly 2 decimal places (PAYable requirement) ──
const formatAmount = (num) => Number(num).toFixed(2);

// Reserve every line and create the order in one transaction. Pending card
// reservations remain held until the gateway outcome is reconciled.
const initiateCartOrder = async (req, res) => {
  const mongoose = require('mongoose');
  const { cartItems, shippingAddress, requestId, paymentMethod, promoCode, expectedTotal } = req.body;
  if (!Array.isArray(cartItems) || !cartItems.length || cartItems.length > 100 || cartItems.some(item => !item || !mongoose.isValidObjectId(item.product)) || !/^[a-f0-9-]{36}$/i.test(requestId || '') || !['Card Payment', 'Cash on Delivery'].includes(paymentMethod) || !shippingAddress || ['firstName', 'lastName', 'email', 'phoneNumber', 'address', 'city'].some(key => typeof shippingAddress[key] !== 'string' || !shippingAddress[key].trim())) return res.status(400).json({ message: 'Invalid checkout details.' });
  if (paymentMethod === 'Card Payment' && (!MERCHANT_KEY || !MERCHANT_TOKEN)) return res.status(500).json({ message: 'Payment gateway is not configured.' });
  const fingerprint = crypto.createHash('sha256').update(JSON.stringify({ cartItems: cartItems.map(({ product, size, qty }) => ({ product, size, qty })), shippingAddress, paymentMethod, promoCode: promoCode || '', expectedTotal })).digest('hex');
  const session = await mongoose.startSession();
  try {
    let order, created = false;
    const user = await getAuthUser(req);
    await session.withTransaction(async () => {
      const existing = await Order.findOne({ preorderRequestId: requestId }).session(session);
      if (existing) { order = existing; return; }
      const products = await Product.find({ _id: { $in: cartItems.map(item => item.product) } }).session(session);
      let pricing;
      try { pricing = calculateCartPricing(cartItems, products); } catch (err) { const e = new Error(err.message); e.status = 400; throw e; }
      const byId = new Map(products.map(product => [String(product._id), product]));
      const groups = new Map();
      for (const item of cartItems) {
        const product = byId.get(String(item.product));
        const key = product.isPreorder ? String(product._id) : `${product._id}:${item.size}`;
        const group = groups.get(key) || { product, size: item.size, qty: 0 };
        group.qty += item.qty;
        groups.set(key, group);
      }
      if (!products.some(product => product.isPreorder)) { const e = new Error('No preorder items in cart.'); e.status = 400; throw e; }
      for (const { product, size, qty } of [...groups.values()].sort((a, b) => String(a.product._id).localeCompare(String(b.product._id)))) {
        const filter = product.isPreorder ? { _id: product._id, isPreorder: true, $expr: { $lte: [{ $add: ['$preorderReserved', qty] }, '$preorderLimit'] } } : { _id: product._id, isPreorder: { $ne: true }, [`countInStock.${size}`]: { $gte: qty } };
        const update = product.isPreorder ? { $inc: { preorderReserved: qty } } : { $inc: { [`countInStock.${size}`]: -qty } };
        const result = await Product.updateOne(filter, update, { session });
        if (!result.modifiedCount) { const e = new Error(`Availability changed for ${product.name}. Please update your cart.`); e.status = 409; throw e; }
      }
      const settings = await Settings.findOne().session(session);
      let promoDiscount = 0, cardDiscount = 0, coupon;
      if (settings?.promoCodeFeature?.isActive && typeof promoCode === 'string' && promoCode.trim()) {
        const found = await Coupon.findOne({ code: promoCode.trim().toUpperCase(), isActive: true }).session(session);
        if (found?.percentage > 0) { promoDiscount = Math.round(pricing.itemsPrice * found.percentage / 100); coupon = { code: found.code, percentage: found.percentage, discountAmount: promoDiscount }; }
      }
      const offer = settings?.cardPaymentDiscount, now = new Date();
      if (paymentMethod === 'Card Payment' && offer?.isActive && offer.percentage > 0 && (!offer.activeFrom || now >= offer.activeFrom) && (!offer.activeUntil || now <= offer.activeUntil)) cardDiscount = Math.round(Math.max(0, pricing.itemsPrice - promoDiscount) * offer.percentage / 100);
      const discountPrice = promoDiscount + cardDiscount;
      const calculatedTotal = Math.max(0, Math.round((pricing.totalPrice - discountPrice) * 100) / 100);
      if (!Number.isFinite(expectedTotal) || Math.round(expectedTotal * 100) !== Math.round(calculatedTotal * 100)) { const e = new Error('Prices or discounts changed. Please refresh your cart and review the total.'); e.status = 409; throw e; }
      const invoiceId = `P${crypto.randomBytes(9).toString('hex')}`;
      const docs = await Order.create([{ preorderRequestId: requestId, cartFingerprint: fingerprint, isPreorder: true, isCartOrder: true, user: user?._id, orderNumber: invoiceId, orderItems: cartItems.map(item => { const product = byId.get(String(item.product)); return { product: product._id, name: product.name, size: item.size, qty: item.qty, price: product.price, image: product.images?.[0]?.url || '/images/salt-fade-bright.svg' }; }), shippingAddress, paymentMethod, itemsPrice: pricing.itemsPrice, handlingFee: pricing.handlingFee, shippingPrice: pricing.shippingPrice, taxPrice: 0, discountPrice, coupon, totalPrice: calculatedTotal, isPaid: false, status: paymentMethod === 'Card Payment' ? 'Pending Payment' : 'Processing', paymentResult: { id: invoiceId } }], { session });
      order = docs[0];
      created = true;
    });
    if (!order || order.cartFingerprint !== fingerprint || order.isPaid || (paymentMethod === 'Card Payment' && order.status !== 'Pending Payment')) return res.status(409).json({ message: 'This checkout request has already been processed.' });
    if (paymentMethod === 'Cash on Delivery') { if (created) { sendOrderEmail(order, 'buyer'); sendOrderEmail(order, 'admin'); } return res.status(201).json({ orderId: order._id, orderNumber: order.orderNumber, pricing: { totalPrice: order.totalPrice } }); }
    const invoiceId = order.paymentResult.id, amount = formatAmount(order.totalPrice), frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173', address = order.shippingAddress;
    return res.status(201).json({ orderId: order._id, orderNumber: order.orderNumber, pricing: { itemsPrice: order.itemsPrice, handlingFee: order.handlingFee, shippingPrice: order.shippingPrice, discountPrice: order.discountPrice, totalPrice: order.totalPrice }, paymentParams: { logoUrl: 'https://ipgpublic-mer-logo.s3.ap-southeast-1.amazonaws.com/live/Salt_and_Fade_Clothing_916385a5-c084-472b-b8f1-56fe744ae379.png', returnUrl: `${frontendUrl}/payment/return`, notifyUrl: `${process.env.BACKEND_URL || frontendUrl}/api/payment/notify`, refererUrl: frontendUrl, checkValue: computeCheckValue(invoiceId, amount), orderDescription: `Salt and Fade Order ${order.orderNumber}`, invoiceId, merchantKey: MERCHANT_KEY, customerFirstName: address.firstName, customerLastName: address.lastName, customerMobilePhone: address.phoneNumber, customerEmail: address.email, billingAddressStreet: address.address, billingAddressCity: address.city, billingAddressCountry: 'LKA', billingAddressPostcodeZip: address.postalCode || '0000', amount, currencyCode: 'LKR', paymentType: '1' } });
  } catch (error) { console.error('Cart order failed:', error.message); return res.status(error.status || 500).json({ message: error.status ? error.message : 'Unable to place the order. Please retry.' }); }
  finally { await session.endSession(); }
};

// Preorders retain their reservation while payment is pending, including after a
// failed callback, until an operator reconciles it with the payment provider.
const initiatePreorder = async (req, res) => {
  const mongoose = require('mongoose');
  const { productId, quantities, shippingAddress, requestId } = req.body;
  const sizes = ['S', 'M', 'L', 'XL'];
  if (!mongoose.isValidObjectId(productId) || typeof requestId !== 'string' || !/^[a-f0-9-]{36}$/i.test(requestId) || !quantities || sizes.some(size => !Number.isSafeInteger(quantities[size]) || quantities[size] < 0) || !shippingAddress || ['firstName', 'lastName', 'email', 'phoneNumber', 'address', 'city'].some(key => typeof shippingAddress[key] !== 'string' || !shippingAddress[key].trim())) return res.status(400).json({ message: 'Invalid preorder details.' });
  const qty = sizes.reduce((sum, size) => sum + quantities[size], 0);
  if (!Number.isSafeInteger(qty) || qty < 1) return res.status(400).json({ message: 'Select at least one item.' });
  if (!MERCHANT_KEY || !MERCHANT_TOKEN) return res.status(500).json({ message: 'Payment gateway is not configured.' });
  const session = await mongoose.startSession();
  try {
    let order;
    const user = await getAuthUser(req);
    await session.withTransaction(async () => {
      const existing = await Order.findOne({ preorderRequestId: requestId }).session(session);
      if (existing) { order = existing; return; }
      const product = await Product.findOne({ _id: productId, isPreorder: true }).session(session);
      if (!product || !Number.isFinite(product.price) || product.price < 0) { const e = new Error('Preorder item unavailable.'); e.status = 400; throw e; }
      const reserved = await Product.updateOne({ _id: productId, isPreorder: true, $expr: { $lte: [{ $add: ['$preorderReserved', qty] }, '$preorderLimit'] } }, { $inc: { preorderReserved: qty } }, { session });
      if (!reserved.modifiedCount) { const e = new Error('Not enough preorder places remain. Please refresh and try again.'); e.status = 409; throw e; }
      let pricing;
      try { pricing = calculatePreorder(product.price, product.preorderHandlingPercent, qty); } catch { const e = new Error('Invalid preorder amount.'); e.status = 400; throw e; }
      const { unitPrice, itemsPrice, handlingFee, shippingPrice, totalPrice } = pricing;
      const invoiceId = `P${crypto.randomBytes(9).toString('hex')}`;
      const docs = await Order.create([{ preorderRequestId: requestId, isPreorder: true, user: user?._id, orderNumber: invoiceId, orderItems: sizes.filter(size => quantities[size]).map(size => ({ product: product._id, name: product.name, size, qty: quantities[size], price: unitPrice, image: product.images?.[0]?.url || '/images/salt-fade-bright.svg' })), shippingAddress, paymentMethod: 'Card Payment', itemsPrice, handlingFee, handlingPercent: product.preorderHandlingPercent, shippingPrice, taxPrice: 0, totalPrice, isPaid: false, status: 'Pending Payment', paymentResult: { id: invoiceId } }], { session });
      order = docs[0];
    });
    if (!order || order.isPaid || order.status !== 'Pending Payment' || String(order.orderItems[0].product) !== productId) return res.status(409).json({ message: 'This preorder request has already been processed.' });
    const invoiceId = order.paymentResult.id, amount = formatAmount(order.totalPrice);
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const address = order.shippingAddress;
    res.status(201).json({ orderId: order._id, orderNumber: order.orderNumber, pricing: { itemsPrice: order.itemsPrice, handlingFee: order.handlingFee, shippingPrice: order.shippingPrice, totalPrice: order.totalPrice }, paymentParams: { logoUrl: 'https://ipgpublic-mer-logo.s3.ap-southeast-1.amazonaws.com/live/Salt_and_Fade_Clothing_916385a5-c084-472b-b8f1-56fe744ae379.png', returnUrl: `${frontendUrl}/payment/return`, notifyUrl: `${process.env.BACKEND_URL || frontendUrl}/api/payment/notify`, refererUrl: frontendUrl, checkValue: computeCheckValue(invoiceId, amount), orderDescription: `Salt and Fade Preorder ${order.orderNumber}`, invoiceId, merchantKey: MERCHANT_KEY, customerFirstName: address.firstName, customerLastName: address.lastName, customerMobilePhone: address.phoneNumber, customerEmail: address.email, billingAddressStreet: address.address, billingAddressCity: address.city, billingAddressCountry: 'LKA', billingAddressPostcodeZip: address.postalCode || '0000', amount, currencyCode: 'LKR', paymentType: '1' } });
  } catch (error) {
    console.error('Preorder initiation failed:', error.message);
    res.status(error.status || 500).json({ message: error.status ? error.message : 'Unable to reserve this preorder. Please try again.' });
  } finally { await session.endSession(); }
};

// ── Helper: optional JWT auth (same pattern as orderController) ───────────────
const getAuthUser = async (req) => {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer')) {
    try {
      const token = auth.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'fallbacksecret');
      return await User.findById(decoded.id).select('-password');
    } catch {
      return null;
    }
  }
  return null;
};

// @desc    Initiate a card payment — create pending order + return PAYable params
// @route   POST /api/payment/initiate
// @access  Public (Guest & Registered)
const initiatePayment = async (req, res) => {
  try {
    const {
      orderItems,
      shippingAddress,
      itemsPrice,
      shippingPrice,
      totalPrice,
      promoCode,
    } = req.body;

    if (!orderItems || orderItems.length === 0) {
      return res.status(400).json({ message: 'No order items provided.' });
    }

    if (!MERCHANT_KEY || !MERCHANT_TOKEN) {
      console.error('PAYable credentials missing in environment variables.');
      return res.status(500).json({ message: 'Payment gateway is not configured.' });
    }

    // 1. Optional auth
    const authenticatedUser = await getAuthUser(req);

    // 2. Stock validation (same as addOrderItems)
    for (const item of orderItems) {
      const product = await Product.findById(item.product);
      if (!product) {
        return res.status(404).json({ message: `Product "${item.name}" not found.` });
      }
      if (product.isPreorder) return res.status(400).json({ message: 'Preorder items must be ordered separately.' });
      const availableStock = product.countInStock ? product.countInStock[item.size] : 0;
      if (typeof availableStock !== 'number' || availableStock < item.qty) {
        if (availableStock <= 0) {
          return res.status(400).json({
            message: `Sorry! "${item.name}" (Size: ${item.size}) is currently out of stock.`,
          });
        } else {
          return res.status(400).json({
            message: `Sorry! We only have ${availableStock} units of "${item.name}" (Size: ${item.size}) left.`,
          });
        }
      }
    }

    // 3. Generate sequential order number & invoiceId (PAYable max = 20 chars)
    const orderCount = await Order.countDocuments();
    const orderNumber = (orderCount + 1).toString().padStart(4, '0');
    const invoiceId = `INV${Date.now()}`;

    // 3.5 Calculate Discounts (Promo Code and/or Card Payment Offer)
    const settings = await Settings.findOne();
    let promoDiscount = 0;
    let cardDiscount = 0;
    let appliedCoupon = null;

    // 3.5.1 Validate and apply promo code if feature is enabled
    if (
      settings?.promoCodeFeature?.isActive &&
      promoCode &&
      typeof promoCode === 'string' &&
      promoCode.trim()
    ) {
      const cleanCode = promoCode.toUpperCase().trim();
      const coupon = await Coupon.findOne({ code: cleanCode, isActive: true });
      if (coupon && coupon.percentage > 0) {
        promoDiscount = Math.round((itemsPrice * coupon.percentage) / 100);
        appliedCoupon = {
          code: coupon.code,
          percentage: coupon.percentage,
          discountAmount: promoDiscount,
        };
      }
    }

    // 3.5.2 Apply card payment offer if active
    if (
      settings &&
      settings.cardPaymentDiscount &&
      settings.cardPaymentDiscount.isActive &&
      typeof settings.cardPaymentDiscount.percentage === 'number' &&
      settings.cardPaymentDiscount.percentage > 0
    ) {
      const { percentage, activeFrom, activeUntil } = settings.cardPaymentDiscount;
      const now = new Date();
      const isWithinTime = (!activeFrom || now >= new Date(activeFrom)) && (!activeUntil || now <= new Date(activeUntil));

      if (isWithinTime) {
        const eligibleItemsPrice = Math.max(0, itemsPrice - promoDiscount);
        cardDiscount = Math.round((eligibleItemsPrice * percentage) / 100);
      }
    }

    const totalDiscount = promoDiscount + cardDiscount;
    const finalTotal = Math.max(0, itemsPrice + (shippingPrice || 0) - totalDiscount);

    // 4. Create PENDING order in DB (isPaid = false, status = 'Pending Payment')
    const order = new Order({
      orderItems,
      user: authenticatedUser ? authenticatedUser._id : null,
      orderNumber,
      shippingAddress,
      paymentMethod: 'Card Payment',
      itemsPrice,
      taxPrice: 0,
      shippingPrice,
      totalPrice: finalTotal,
      discountPrice: totalDiscount,
      coupon: appliedCoupon || undefined,
      isPaid: false,
      status: 'Pending Payment',
      paymentResult: {
        id: invoiceId, // Store invoiceId here temporarily so webhook can find it!
      }
    });

    const createdOrder = await order.save();

    // Removed immediate stock reduction here per user request. 
    // Stock will be reduced only after successful payment confirmation.

    // 6. Build PAYable payment params
    const amount = formatAmount(finalTotal);
    const currencyCode = 'LKR';
    const checkValue = computeCheckValue(invoiceId, amount, currencyCode);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const returnUrl = `${frontendUrl}/payment/return`;
    // The webhook URL where PAYable will POST the secure status
    const notifyUrl = `${process.env.BACKEND_URL || frontendUrl}/api/payment/notify`;

    const paymentParams = {
      logoUrl:
        'https://ipgpublic-mer-logo.s3.ap-southeast-1.amazonaws.com/live/Salt_and_Fade_Clothing_916385a5-c084-472b-b8f1-56fe744ae379.png',
      returnUrl,
      notifyUrl,
      refererUrl: frontendUrl,
      checkValue,
      // PAYable does not allow & or # in orderDescription
      orderDescription: `Salt and Fade Order ${orderNumber}`,
      invoiceId,
      merchantKey: MERCHANT_KEY,
      customerFirstName: shippingAddress.firstName,
      customerLastName: shippingAddress.lastName,
      customerMobilePhone: shippingAddress.phoneNumber,
      customerEmail: shippingAddress.email,
      billingAddressStreet: shippingAddress.address,
      billingAddressCity: shippingAddress.city,
      billingAddressCountry: 'LKA',
      billingAddressPostcodeZip: shippingAddress.postalCode || '0000',
      amount,
      currencyCode,
      paymentType: '1', // One-time payment
    };

    res.status(201).json({
      orderId: createdOrder._id,
      orderNumber: createdOrder.orderNumber,
      paymentParams,
    });
  } catch (error) {
    console.error('initiatePayment error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Check order status from DB (frontend polls this on return page)
// @route   POST /api/payment/confirm
// @access  Public
const confirmPayment = async (req, res) => {
  try {
    const { orderId } = req.body;
    const order = await Order.findById(orderId);
    
    if (!order) {
      return res.status(404).json({ message: 'Order not found.' });
    }

    if (order.isPaid || (order.isCartOrder && order.paymentMethod === 'Cash on Delivery' && order.status === 'Processing')) {
      return res.status(200).json({ success: true, order });
    } else if (order.status === 'Payment Failed') {
      return res.status(200).json({ success: false, message: 'Payment failed.', order });
    } else {
      // Still pending webhook
      return res.status(200).json({ success: 'pending', order });
    }
  } catch (error) {
    console.error('confirmPayment error:', error);
    res.status(500).json({ message: error.message });
  }
};

// @desc    Handle server-to-server webhook from PAYable
// @route   POST /api/payment/notify
// @access  Public
const handleNotify = async (req, res) => {
  try {
    const {
      merchantKey,
      payableOrderId,
      payableTransactionId,
      payableAmount,
      payableCurrency,
      invoiceNo,
      statusCode,
      statusMessage,
      checkValue,
    } = req.body;

    require('fs').appendFileSync('payable-webhook.log', JSON.stringify({ timestamp: new Date(), body: req.body }) + '\\n');

    // 1. Verify Hash
    const hashedToken = crypto.createHash('sha512').update(MERCHANT_TOKEN).digest('hex').toUpperCase();
    const dataString = `${merchantKey}|${payableOrderId}|${payableTransactionId}|${payableAmount}|${payableCurrency}|${invoiceNo}|${statusCode}|${hashedToken}`;
    const generatedCheckValue = crypto.createHash('sha512').update(dataString).digest('hex').toUpperCase();

    if (generatedCheckValue !== checkValue) {
      console.error('PAYable Webhook CheckValue Mismatch!');
      return res.status(400).json({ error: 'Invalid hash' });
    }

    // 2. Find Order by invoiceId (we saved invoiceId in order creation, wait we didn't save it to DB! Let's find by orderNumber or just ID? Oh we didn't save invoiceId to DB! Wait!)
    // Actually, we generated invoiceNo as `INV${Date.now()}` but we didn't save it. We only returned it to frontend.
    // Let's modify initiatePayment to save invoiceId to `paymentResult.id` so we can find it!
    // Or we can extract the original order. Wait! 
    const order = await Order.findOne({ 'paymentResult.id': invoiceNo });
    
    if (!order) {
       // fallback: find by invoiceNo string matching if needed, or if we modify initiatePayment below.
       // Let's just respond 200 so PAYable stops retrying if order not found.
       return res.status(200).json({ Status: 200 });
    }

    if (order.isPreorder) {
      if (merchantKey !== MERCHANT_KEY || payableCurrency !== 'LKR' || formatAmount(payableAmount) !== formatAmount(order.totalPrice)) return res.status(400).json({ error: 'Payment details do not match order' });
      if (String(statusCode) === '1') {
        const updated = await Order.findOneAndUpdate({ _id: order._id, isPaid: false, status: 'Pending Payment' }, { $set: { isPaid: true, paidAt: new Date(), status: 'Processing', 'paymentResult.status': 'APPROVED', 'paymentResult.update_time': new Date().toISOString() } }, { new: true });
        if (updated) { sendOrderEmail(updated, 'buyer'); sendOrderEmail(updated, 'admin'); }
      }
      return res.status(200).json({ Status: 200 });
    }

    if (order.isPaid) {
      return res.status(200).json({ Status: 200 });
    }

    if (String(statusCode) === '1') {
      order.isPaid = true;
      order.paidAt = Date.now();
      order.status = 'Processing';
      order.paymentResult = {
        id: payableTransactionId,
        status: 'APPROVED',
        update_time: new Date().toISOString(),
        email_address: '',
      };

      // Reduce stock ONLY upon successful payment
      for (const item of order.orderItems) {
        const product = await Product.findById(item.product);
        if (product) {
          product.countInStock[item.size] = Math.max(
            0,
            product.countInStock[item.size] - item.qty
          );
          await product.save();
        }
      }

      // Clear user cart if logged in
      if (order.user) {
        const user = await User.findById(order.user);
        if (user) {
          user.cart = [];
          await user.save();
        }
      }

      // Send Order Placed Emails
      sendOrderEmail(order, 'buyer');
      sendOrderEmail(order, 'admin');
    } else {
      order.status = 'Payment Failed';
    }

    await order.save();
    return res.status(200).json({ Status: 200 });

  } catch (error) {
    console.error('PAYable Webhook Error:', error);
    return res.status(500).json({ error: error.message });
  }
};

// @desc    Get a single order by ID (used by return page to display order details)
// @route   GET /api/payment/order/:id
// @access  Public (return page needs this without auth)
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);
    if (!order) return res.status(404).json({ message: 'Order not found' });
    res.json(order);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { initiatePayment, initiatePreorder, initiateCartOrder, confirmPayment, getOrderById, handleNotify };
