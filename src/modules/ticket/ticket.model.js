const mongoose = require('mongoose');
const { TICKET_STATUS, TICKET_PRIORITY } = require('../../constants/enums');

const ticketSchema = new mongoose.Schema(
  {
    // FIX H-2 + C-9: Use sparse unique index. Generation via pre-save with atomic counter approach.
    ticketNumber: { type: String, unique: true, sparse: true },
    raisedBy: { type: mongoose.Schema.Types.ObjectId, required: true },
    raisedByModel: { type: String, enum: ['User', 'Vendor'], required: true },
    subject: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, required: true, maxlength: 3000 },
    category: {
      type: String,
      enum: ['billing', 'technical', 'appointment', 'account', 'vendor', 'other'],
      default: 'other',
    },
    priority: { type: String, enum: Object.values(TICKET_PRIORITY), default: TICKET_PRIORITY.MEDIUM },
    status: { type: String, enum: Object.values(TICKET_STATUS), default: TICKET_STATUS.OPEN },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    messages: [
      {
        sender: { type: mongoose.Schema.Types.ObjectId, required: true },
        senderModel: { type: String, enum: ['User', 'Vendor', 'AdminUser'], required: true },
        message: { type: String, required: true, maxlength: 3000 },
        attachments: [{ url: String, publicId: String, filename: String }],
        sentAt: { type: Date, default: Date.now },
      },
    ],
    resolvedAt: { type: Date, default: null },
    closedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// FIX H-2: ticketNumber unique:true already creates index — no explicit .index() needed
ticketSchema.index({ raisedBy: 1 });
ticketSchema.index({ status: 1 });
ticketSchema.index({ assignedTo: 1 });
ticketSchema.index({ createdAt: -1 });

// FIX C-9: Race-condition-safe ticket number using findOneAndUpdate atomic counter
ticketSchema.pre('save', async function (next) {
  if (!this.isNew || this.ticketNumber) return next();
  try {
    const Counter = mongoose.model('Counter');
    const counter = await Counter.findOneAndUpdate(
      { _id: 'ticket' },
      { $inc: { seq: 1 } },
      { new: true, upsert: true }
    );
    this.ticketNumber = `TKT-${String(counter.seq).padStart(6, '0')}`;
  } catch (err) {
    return next(err);
  }
  next();
});

const Ticket = mongoose.model('Ticket', ticketSchema);
module.exports = Ticket;
