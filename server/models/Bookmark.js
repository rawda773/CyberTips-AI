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
  createdAt: {
    type: Date,
    default: Date.now,
  }
});

// Avoid duplicate bookmarks for a user on the same item
BookmarkSchema.index({ userId: 1, type: 1, tipId: 1, newsId: 1 }, { unique: true });

module.exports = mongoose.model('Bookmark', BookmarkSchema);
