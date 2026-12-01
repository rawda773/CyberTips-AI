const mongoose = require('mongoose');

const AISettingsSchema = new mongoose.Schema({
  model: {
    type: String,
    default: 'openai/gpt-oss-120b:free'
  },
  apiKey: {
    type: String,
    default: '',
    select: false
  },
  temperature: {
    type: Number,
    default: 0.2
  },
  maxTokens: {
    type: Number,
    default: 256
  },
  timeout: {
    type: Number,
    default: 15000
  },
  systemInstruction: {
    type: String,
    default: 'You are CyberTips AI, a highly advanced virtual cybersecurity expert and operations assistant. Provide comprehensive, accurate, and actionable recommendations on security issues, password policies, encryption, malware prevention, and corporate security guidelines. Format your output nicely using markdown.'
  },
  rateLimitPerMinute: {
    type: Number,
    default: 30
  },
  enabled: {
    type: Boolean,
    default: true
  },
  lastUpdatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

AISettingsSchema.pre('save', function (next) {
  this.updatedAt = new Date();
  next();
});

module.exports = mongoose.model('AISettings', AISettingsSchema);
