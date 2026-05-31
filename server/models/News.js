const mongoose = require('mongoose');

const NewsSchema = new mongoose.Schema({
  hnId: {
    type: Number,
    required: true,
    unique: true,
  },
  title: {
    type: String,
    required: true,
    trim: true,
  },
  url: {
    type: String,
    default: '',
  },
  score: {
    type: Number,
    default: 0,
  },
  time: {
    type: Number,
    default: 0,
  },
  summary: {
    type: String,
    default: '',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

module.exports = mongoose.model('News', NewsSchema);
