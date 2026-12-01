const mongoose = require('mongoose');

const SecurityLogSchema = new mongoose.Schema({
  eventType: {
    type: String,
    required: true,
    trim: true,
  },
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  email: {
    type: String,
    default: '',
  },
  ipAddress: {
    type: String,
    default: '127.0.0.1',
  },
  userAgent: {
    type: String,
    default: '',
  },
  details: {
    type: String,
    default: '',
  },
  status: {
    type: String,
    enum: ['success', 'failed'],
    default: 'success',
  },
  alertStatus: {
    type: String,
    enum: ['active', 'resolved'],
    default: 'active'
  },
  alertSeverity: {
    type: String,
    enum: ['Critical', 'Warning', 'Info'],
    default: 'Warning'
  },
  timestamp: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('SecurityLog', SecurityLogSchema);
