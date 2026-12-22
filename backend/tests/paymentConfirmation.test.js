const { test } = require('node:test');
const assert = require('node:assert/strict');
const Order = require('../models/Order');
const { confirmPayment } = require('../controllers/paymentController');

test('confirmation distinguishes placed COD orders, paid orders, and pending or failed payments', async () => {
  const original = Order.findById;
  try {
    for (const [order, expected] of [
      [{ paymentMethod: 'Cash on Delivery', status: 'Processing', isPaid: false }, true],
      [{ paymentMethod: 'Cash on Delivery', status: 'Processing', isCartOrder: true, isPreorder: true, isPaid: false }, true],
      [{ paymentMethod: 'Card Payment', status: 'Processing', isPaid: true }, true],
      [{ paymentMethod: 'Card Payment', status: 'Processing', isPreorder: true, isPaid: true }, true],
      [{ paymentMethod: 'Card Payment', status: 'Pending Payment', isPaid: false }, 'pending'],
      [{ paymentMethod: 'Card Payment', status: 'Payment Failed', isPaid: false }, false],
    ]) {
      Order.findById = async () => order;
      const res = { status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
      await confirmPayment({ body: { orderId: 'test' } }, res);
      assert.equal(res.statusCode, 200);
      assert.equal(res.body.success, expected);
    }
  } finally {
    Order.findById = original;
  }
});
