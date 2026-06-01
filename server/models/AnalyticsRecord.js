const mongoose = require('mongoose');

const AnalyticsRecordSchema = new mongoose.Schema({
  label: {
    type: String,
    required: true,
    trim: true,
  },
  detail: {
    type: String,
    default: '',
  },
  value: {
    type: Number,
    default: 0,
  },
  type: {
    type: String,
    trim: true,
    default: 'metric',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = mongoose.model('AnalyticsRecord', AnalyticsRecordSchema);
