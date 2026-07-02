const mongoose = require('mongoose');

const crmSchema = new mongoose.Schema(
  {
    contact: {
      name: { type: String, required: true },
      email: { type: String, default: '' },
      mobile: { type: String, default: '' },
    },
    contactType: { type: String, enum: ['user', 'vendor', 'prospect'], default: 'prospect' },
    userRef: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    vendorRef: { type: mongoose.Schema.Types.ObjectId, ref: 'Vendor', default: null },
    stage: {
      type: String,
      enum: ['new', 'contacted', 'qualified', 'proposal', 'closed_won', 'closed_lost'],
      default: 'new',
    },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser', default: null },
    notes: [
      {
        text: { type: String, required: true },
        addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'AdminUser' },
        addedAt: { type: Date, default: Date.now },
      },
    ],
    nextFollowUp: { type: Date, default: null },
    tags: [{ type: String }],
    source: { type: String, default: 'manual' },
  },
  { timestamps: true }
);

crmSchema.pre('validate', function (next) {
  if (!this.contact?.email && !this.contact?.mobile) {
    return next(
      new Error('At least one of contact email or mobile is required.')
    );
  }

  next();
});

crmSchema.index({ 'contact.email': 1 });
crmSchema.index({ 'contact.mobile': 1 });
crmSchema.index({ assignedTo: 1 });
crmSchema.index({ stage: 1 });
crmSchema.index({ nextFollowUp: 1 });

const CRMRecord = mongoose.model('CRMRecord', crmSchema);
module.exports = { CRMRecord };
