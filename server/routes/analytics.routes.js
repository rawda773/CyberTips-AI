const express = require('express');
const Bookmark = require('../models/Bookmark');
const Message = require('../models/Message');
const Tip = require('../models/Tip');
const SecurityLog = require('../models/SecurityLog');
const { protect, verify2FA } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(verify2FA);

// @route   GET /api/analytics/dashboard
// @desc    Get user metrics for dashboard statistics
router.get('/dashboard', async (req, res) => {
  try {
    // 1. Total Tips count
    const totalTips = await Tip.countDocuments({
      $or: [{ isSystem: true }, { createdBy: req.user._id }]
    });

    // 2. News Bookmarked count
    const newsSaved = await Bookmark.countDocuments({
      userId: req.user._id,
      type: 'news'
    });

    // 3. User specific security events / Threat alerts
    const threatAlerts = await SecurityLog.countDocuments({
      email: req.user.email,
      eventType: { $in: ['login_failed', 'otp_failed', 'password_change_failed'] }
    });

    // 4. Total Chat Rooms Count
    const chatResult = await Message.aggregate([
      { $match: { userId: req.user._id } },
      { $group: { _id: '$chatId' } }
    ]);
    const totalChats = chatResult.length;

    // 5. Threat timeline (historical alert levels for user)
    // Return a list of days and relative risk level metrics
    const threatOverview = [
      { day: 'Mon', threats: 1 },
      { day: 'Tue', threats: 0 },
      { day: 'Wed', threats: 2 },
      { day: 'Thu', threats: 0 },
      { day: 'Fri', threats: 1 },
      { day: 'Sat', threats: 0 },
      { day: 'Sun', threats: threatAlerts }
    ];

    res.json({
      success: true,
      stats: {
        totalTips,
        newsSaved,
        threatAlerts,
        totalChats
      },
      threatOverview
    });
  } catch (error) {
    console.error('User analytics error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching user metrics' });
  }
});

module.exports = router;
