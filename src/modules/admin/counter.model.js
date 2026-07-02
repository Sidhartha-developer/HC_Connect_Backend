const mongoose = require('mongoose');

/**
 * Atomic sequence counter collection.
 * Used for race-condition-safe sequential IDs (tickets, invoices).
 * findOneAndUpdate with $inc is atomic in MongoDB.
 */
const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true }, // e.g. 'ticket', 'invoice'
  seq: { type: Number, default: 0 },
});

const Counter = mongoose.model('Counter', counterSchema);
module.exports = Counter;
