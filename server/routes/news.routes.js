const express = require('express');
const News = require('../models/News');
const Bookmark = require('../models/Bookmark');
const { fetchHackerNews } = require('../services/news.service');
const { protect, verify2FA } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(verify2FA);

// @route   GET /api/news
// @desc    Fetch news, supports search
router.get('/', async (req, res) => {
  const { search } = req.query;

  try {
    let query = {};
    if (search) {
      query.title = { $regex: search, $options: 'i' };
    }

    const newsList = await News.find(query).sort({ time: -1 }).limit(40);
    res.json({ success: true, news: newsList });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching news list' });
  }
});

// @route   POST /api/news/sync
// @desc    Manually sync articles from Hacker News API
router.post('/sync', async (req, res) => {
  try {
    const updated = await fetchHackerNews();
    res.json({
      success: true,
      message: `Synchronization complete. Found ${updated.length} new cybersecurity articles.`,
      addedCount: updated.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'News sync failed' });
  }
});

// @route   POST /api/news/bookmarks/toggle/:id
// @desc    Toggle news bookmark status
router.post('/bookmarks/toggle/:id', async (req, res) => {
  try {
    const newsItem = await News.findById(req.params.id);
    if (!newsItem) {
      return res.status(404).json({ success: false, message: 'News article not found' });
    }

    const existing = await Bookmark.findOne({
      userId: req.user._id,
      type: 'news',
      newsId: newsItem._id
    });

    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return res.json({ success: true, bookmarked: false, message: 'Bookmark removed' });
    } else {
      await Bookmark.create({
        userId: req.user._id,
        type: 'news',
        newsId: newsItem._id,
        metadata: {
          title: newsItem.title,
          description: newsItem.summary || '',
          category: '',
          url: newsItem.url,
          summary: newsItem.summary || '',
          source: newsItem.source || 'Hacker News',
          by: newsItem.by || '',
          score: newsItem.score || 0,
          time: newsItem.time || Math.floor(Date.now() / 1000),
          thumbnail: ''
        }
      });
      return res.json({ success: true, bookmarked: true, message: 'Bookmark saved' });
    }
  } catch (error) {
    console.error('Bookmark toggle error:', error);
    res.status(500).json({ success: false, message: 'Server error toggling bookmark' });
  }
});

// @route   GET /api/news/bookmarks
// @desc    Get bookmarked news articles for user
router.get('/bookmarks', async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user._id, type: 'news' })
      .populate('newsId');
    
    const news = bookmarks.map((b) => {
      const snapshot = b.metadata || {};
      const item = b.newsId;
      return {
        _id: item?._id || b.newsId,
        bookmarkId: b._id,
        type: 'news',
        title: snapshot.title || item?.title || '',
        summary: snapshot.summary || item?.summary || '',
        url: snapshot.url || item?.url || '',
        source: snapshot.source || item?.source || 'Hacker News',
        by: snapshot.by || item?.by || '',
        score: snapshot.score ?? item?.score ?? 0,
        time: snapshot.time || item?.time || 0,
        bookmarkedAt: b.bookmarkedAt,
      };
    });
    res.json({ success: true, news });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching bookmarked news' });
  }
});

module.exports = router;
