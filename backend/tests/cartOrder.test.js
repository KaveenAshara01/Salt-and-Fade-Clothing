const { test } = require('node:test');
const assert = require('node:assert/strict');

test('cart order reserves preorder capacity and signs server-calculated amount', async () => {
  process.env.PAYABLE_MERCHANT_ID = 'test-merchant';
  process.env.PAYABLE_MERCHANT_TOKEN = 'test-token';
  const mongoose = require('mongoose');
  const Product = require('../models/Product');
  const Order = require('../models/Order');
  const Settings = require('../models/Settings');
  const { initiateCartOrder } = require('../controllers/paymentController');
  const id = '507f1f77bcf86cd799439011';
  const product = { _id: id, name: 'Tee', price: 1000, isPreorder: true, preorderHandlingPercent: 10, preorderLimit: 3, preorderReserved: 0, images: [] };
  const orders = [];
  const original = { session: mongoose.startSession, find: Product.find, update: Product.updateOne, orderFind: Order.findOne, create: Order.create, settings: Settings.findOne };
  mongoose.startSession = async () => ({ withTransaction: async fn => fn(), endSession: async () => {} });
  Product.find = () => ({ session: async () => [{ ...product }] });
  Product.updateOne = async (_filter, update) => {
    const qty = update.$inc.preorderReserved;
    if (product.preorderReserved + qty > product.preorderLimit) return { modifiedCount: 0 };
    product.preorderReserved += qty;
    return { modifiedCount: 1 };
  };
  Order.findOne = query => ({ session: async () => orders.find(order => order.preorderRequestId === query.preorderRequestId) });
  Order.create = async docs => { const order = { ...docs[0], _id: 'order-id' }; orders.push(order); return [order]; };
  Settings.findOne = () => ({ session: async () => null });
  const call = async requestId => {
    const req = { headers: {}, body: { requestId, cartItems: [{ product: id, size: 'S', qty: 1 }, { product: id, size: 'M', qty: 1 }], paymentMethod: 'Card Payment', expectedTotal: 2650, shippingAddress: { firstName: 'A', lastName: 'B', email: 'a@example.com', phoneNumber: '1', address: 'Road', city: 'Colombo' } } };
    const res = { statusCode: 200, status(code) { this.statusCode = code; return this; }, json(body) { this.body = body; return this; } };
    await initiateCartOrder(req, res); return res;
  };
  try {
    const ids = ['11111111-1111-4111-8111-111111111111', '22222222-2222-4222-8222-222222222222'];
    const results = await Promise.all(ids.map(call));
    assert.deepEqual(results.map(result => result.statusCode).sort(), [201, 409]);
    const winner = results.findIndex(result => result.statusCode === 201);
    assert.equal(results[winner].body.paymentParams.amount, '2650.00');
    assert.equal(product.preorderReserved, 2);
    assert.equal((await call(ids[winner])).statusCode, 201);
    assert.equal(product.preorderReserved, 2);
  } finally {
    mongoose.startSession = original.session; Product.find = original.find; Product.updateOne = original.update; Order.findOne = original.orderFind; Order.create = original.create; Settings.findOne = original.settings;
  }
});
