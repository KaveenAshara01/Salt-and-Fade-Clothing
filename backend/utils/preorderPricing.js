function calculatePreorder(price, percent, quantity) {
  if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(percent) || percent < 0 || percent > 100 || !Number.isSafeInteger(quantity) || quantity < 1) throw new Error('Invalid preorder pricing');
  const unit = Math.round(price * 100);
  const fee = Math.round(unit * percent / 100);
  if (!Number.isSafeInteger((unit + fee) * quantity) || (unit + fee) * quantity > Number.MAX_SAFE_INTEGER - 55000) throw new Error('Preorder total is too large');
  const itemsPrice = unit * quantity / 100;
  const handlingFee = fee * quantity / 100;
  const shippingPrice = itemsPrice >= 9000 ? 0 : quantity >= 3 ? 550 : 450;
  return { unitPrice: unit / 100, itemsPrice, handlingFee, shippingPrice, totalPrice: ((unit + fee) * quantity + shippingPrice * 100) / 100 };
}
module.exports = { calculatePreorder };
