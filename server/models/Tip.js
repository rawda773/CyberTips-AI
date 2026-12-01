const mongoose = require('mongoose');
const { randomUUID } = require('crypto');

const TipSchema = new mongoose.Schema({
  uuid: {
    type: String,
    default: () => randomUUID(),
    unique: true,
    immutable: true,
  },
  title: {
    type: String,
    required: [true, 'Please provide a title'],
    trim: true,
  },
  description: {
    type: String,
    required: [true, 'Please provide a description'],
  },
  category: {
    type: String,
    enum: [
      'Password Security',
      'Phishing Awareness',
      'Social Engineering',
      'Malware Protection',
      'Safe Browsing',
      'Mobile Security',
      'Data Privacy',
      'Network Security',
      'Cloud Security',
      'Incident Response',
      'Password',
      'Phishing',
      'Privacy',
      'Malware',
      'Device Security'
    ],
    required: [true, 'Please provide a category'],
  },
  generatedAt: {
    type: Date,
    default: Date.now,
  },
  isSystem: {
    type: Boolean,
    default: false,
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('Tip', TipSchema);
