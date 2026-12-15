const { test } = require('node:test');
const assert = require('node:assert/strict');
const { calculatePreorder } = require('../utils/preorderPricing');

test('handling is rounded per item and multiplied by quantity', () => {
  assert.deepEqual(calculatePreorder(1000, 10, 3), { unitPrice: 1000, itemsPrice: 3000, handlingFee: 300, shippingPrice: 550, totalPrice: 3850 });
  assert.equal(calculatePreorder(100.01, 2.5, 2).handlingFee, 5.00);
  assert.throws(() => calculatePreorder(100, -1, 2));
});

test('concurrent requests respect capacity and gateway amount comes from server pricing', async () => {
  process.env.PAYABLE_MERCHANT_ID = 'test-merchant';
  process.env.PAYABLE_MERCHANT_TOKEN = 'test-token';
  const mongoose = require('mongoose');
  const Product = require('../models/Product');
  const Order = require('../models/Order');
  const { initiatePreorder } = require('../controllers/paymentController');
  const productId = '507f1f77bcf86cd799439011';
  const product = { _id: productId, isPreorder: true, name: 'Test', price: 1000, preorderHandlingPercent: 10, preorderLimit: 3, preorderReserved: 0, images: [] };
  const orders = [];
  const original = { session: mongoose.startSession, find: Product.findOne, update: Product.updateOne, orderFind: Order.findOne, create: Order.create };
  mongoose.startSession = async () => ({ withTransaction: async fn => fn(), endSession: async () => {} });
  Product.findOne = () => ({ session: async () => ({ ...product }) });
  Product.updateOne = async (_filter, update) => {
    const qty = update.$inc.preorderReserved;
    if (product.preorderReserved + qty > product.preorderLimit) return { modifiedCount: 0 };
    product.preorderReserved += qty;
    return { modifiedCount: 1 };
  };
  Order.findOne = query => ({ session: async () => orders.find(order => order.preorderRequestId === query.preorderRequestId) });
  Order.create = async docs => { const order = { ...docs[0], _id: 'test-order' }; orders.push(order); return [order]; };
  const call = requestId => {
    const req = { headers: {}, body: { productId, requestId, quantities: { S: 1, M: 1, L: 0, XL: 0 }, shippingAddress: { firstName: 'A', lastName: 'B', email: 'a@example.com', phoneNumber: '1', address: 'Road', city: 'Colombo' }, itemsPrice: 1, totalPrice: 1 } };
    const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    return initiatePreorder(req, res).then(() => res);
  };
  try {
    const results = await Promise.all([call('11111111-1111-4111-8111-111111111111'), call('22222222-2222-4222-8222-222222222222')]);
    assert.deepEqual(results.map(r => r.statusCode).sort(), [201, 409]);
    assert.equal(product.preorderReserved, 2);
    assert.equal(results.find(r => r.statusCode === 201).body.paymentParams.amount, '2650.00');
    const repeat = await call(results[0].statusCode === 201 ? '11111111-1111-4111-8111-111111111111' : '22222222-2222-4222-8222-222222222222');
    assert.equal(repeat.statusCode, 201);
    assert.equal(product.preorderReserved, 2);
  } finally {
    mongoose.startSession = original.session; Product.findOne = original.find; Product.updateOne = original.update; Order.findOne = original.orderFind; Order.create = original.create;
  }
});
