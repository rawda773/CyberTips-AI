const mongoose = require('mongoose');

const BookmarkSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  type: {
    type: String,
    enum: ['tip', 'news'],
    required: true,
  },
  tipId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Tip',
    default: null,
  },
  newsId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'News',
    default: null,
  },
  metadata: {
    title: {
      type: String,
      default: ''
    },
    description: {
      type: String,
      default: ''
    },
    category: {
      type: String,
      default: ''
    },
    url: {
      type: String,
      default: ''
    },
    summary: {
      type: String,
      default: ''
    },
    source: {
      type: String,
      default: ''
    },
    by: {
      type: String,
      default: ''
    },
    score: {
      type: Number,
      default: 0
    },
    time: {
      type: Number,
      default: 0
    },
    thumbnail: {
      type: String,
      default: ''
    }
  },
  bookmarkedAt: {
    type: Date,
    default: Date.now,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

// Avoid duplicate bookmarks for a user on the same item
BookmarkSchema.index({ userId: 1, type: 1, tipId: 1, newsId: 1 }, { unique: true });

module.exports = mongoose.model('Bookmark', BookmarkSchema);
