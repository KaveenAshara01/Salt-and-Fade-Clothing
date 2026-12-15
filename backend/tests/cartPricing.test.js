const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculateCartPricing } = require('../utils/cartPricing');

test('mixed cart prices use server product prices and apply handling per preorder item', () => {
  const products = [{ _id: 'pre', price: 1000, isPreorder: true, preorderHandlingPercent: 10 }, { _id: 'regular', price: 500 }];
  const items = [{ product: 'pre', size: 'S', qty: 2, price: 1 }, { product: 'pre', size: 'M', qty: 1 }, { product: 'regular', size: 'L', qty: 1 }];
  assert.deepEqual(calculateCartPricing(items, products), { itemsPrice: 3500, handlingFee: 300, shippingPrice: 550, totalPrice: 4350, quantitiesByProduct: { pre: 3, regular: 1 } });
});

test('rejects invalid quantities and unknown products', () => {
  assert.throws(() => calculateCartPricing([{ product: 'a', size: 'S', qty: -1 }], [{ _id: 'a', price: 100 }]));
  assert.throws(() => calculateCartPricing([{ product: 'missing', size: 'S', qty: 1 }], []));
});

test('cart quote counts preorder quantities across sizes before accepting capacity', async () => {
  const Product = require('../models/Product');
  const { quoteCart } = require('../controllers/orderController');
  const originalFind = Product.find;
  const id = '507f1f77bcf86cd799439011';
  Product.find = async () => [{ _id: id, name: 'Tee', price: 1000, isPreorder: true, preorderHandlingPercent: 10, preorderLimit: 3, preorderReserved: 1 }];
  const call = async items => {
    const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await quoteCart({ body: { cartItems: items } }, res);
    return res;
  };
  try {
    const item = (size, qty) => ({ product: id, size, qty });
    assert.equal((await call([item('S', 1), item('M', 2)])).statusCode, 409);
    const result = await call([item('S', 1), item('M', 1)]);
    assert.equal(result.statusCode, 200);
    assert.equal(result.body.totalPrice, 2650);
  } finally { Product.find = originalFind; }
});
