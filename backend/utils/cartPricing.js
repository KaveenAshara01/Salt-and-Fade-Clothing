// Prices are calculated from database products, never from cart-supplied prices.
const SIZES = new Set(['S', 'M', 'L', 'XL']);

function calculateCartPricing(items, products) {
  if (!Array.isArray(items) || !items.length) throw new Error('No items in cart.');
  const byId = new Map(products.map(product => [String(product._id), product]));
  const totals = new Map();
  let itemCents = 0;
  let feeCents = 0;
  let quantity = 0;
  for (const item of items) {
    const product = byId.get(String(item.product));
    if (!product || !SIZES.has(item.size) || !Number.isSafeInteger(item.qty) || item.qty < 1) throw new Error('Invalid cart item.');
    const unit = Math.round(Number(product.price) * 100);
    const percent = product.isPreorder ? Number(product.preorderHandlingPercent) : 0;
    if (!Number.isSafeInteger(unit) || unit <= 0 || !Number.isFinite(percent) || percent < 0 || percent > 100) throw new Error('Invalid product price.');
    const fee = Math.round(unit * percent / 100);
    itemCents += unit * item.qty;
    feeCents += fee * item.qty;
    quantity += item.qty;
    if (![itemCents, feeCents, quantity, itemCents + feeCents].every(Number.isSafeInteger)) throw new Error('Cart total is too large.');
    const id = String(product._id);
    totals.set(id, (totals.get(id) || 0) + item.qty);
  }
  const shippingCents = itemCents >= 900000 ? 0 : quantity >= 3 ? 55000 : 45000;
  if (!Number.isSafeInteger(itemCents + feeCents + shippingCents)) throw new Error('Cart total is too large.');
  return { itemsPrice: itemCents / 100, handlingFee: feeCents / 100, shippingPrice: shippingCents / 100, totalPrice: (itemCents + feeCents + shippingCents) / 100, quantitiesByProduct: Object.fromEntries(totals) };
}

module.exports = { calculateCartPricing };
