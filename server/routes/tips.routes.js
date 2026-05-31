const express = require('express');
const Tip = require('../models/Tip');
const Bookmark = require('../models/Bookmark');
const SecurityLog = require('../models/SecurityLog');
const { getAIResponse } = require('../config/openrouter');
const { protect, verify2FA } = require('../middleware/auth');

const router = express.Router();

router.use(protect);
router.use(verify2FA);

const CATEGORIES = ['Password', 'Phishing', 'Privacy', 'Malware', 'Safe Browsing', 'Device Security'];

// @route   GET /api/tips
// @desc    Get all tips (system tips + user-created tips)
router.get('/', async (req, res) => {
  try {
    const tips = await Tip.find({
      $or: [
        { isSystem: true },
        { createdBy: req.user._id }
      ]
    }).sort({ createdAt: -1 });

    res.json({ success: true, tips });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching tips' });
  }
});

// @route   POST /api/tips/generate
// @desc    Generate a dynamic cybersecurity tip using AI (OpenRouter)
router.post('/generate', async (req, res) => {
  let { category } = req.body;
  
  if (!category || !CATEGORIES.includes(category)) {
    // Pick a random category
    category = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
  }

  const prompt = [
    {
      role: 'system',
      content: 'You are a cybersecurity expert. Output ONLY a valid JSON object. No Markdown, no explanation.'
    },
    {
      role: 'user',
      content: `Generate one actionable cybersecurity tip under the category "${category}". 
The output MUST be a JSON object exactly formatted like this:
{
  "title": "Short Descriptive Title",
  "description": "Clear explanation of the threat and how to protect against it."
}`
    }
  ];

  try {
    const aiResult = await getAIResponse(prompt);
    let parsedTip;
    
    try {
      // Clean string in case AI returns backticks
      let cleanContent = aiResult.content.trim();
      if (cleanContent.startsWith('```json')) {
        cleanContent = cleanContent.substring(7);
      }
      if (cleanContent.endsWith('```')) {
        cleanContent = cleanContent.substring(0, cleanContent.length - 3);
      }
      parsedTip = JSON.parse(cleanContent.trim());
    } catch (parseErr) {
      console.warn('[TIPS GENERATOR] AI did not return clean JSON, using fallback parsing:', parseErr.message);
      // Regex parsing fallback
      const titleMatch = aiResult.content.match(/"title"\s*:\s*"([^"]+)"/);
      const descMatch = aiResult.content.match(/"description"\s*:\s*"([^"]+)"/);
      
      if (titleMatch && descMatch) {
        parsedTip = {
          title: titleMatch[1],
          description: descMatch[1]
        };
      } else {
        // Ultimate fallback
        parsedTip = {
          title: `Protect Your ${category}`,
          description: `Be cautious of threats regarding ${category}. Maintain software updates and follow secure operating procedures.`
        };
      }
    }

    const tip = await Tip.create({
      title: parsedTip.title,
      description: parsedTip.description,
      category,
      isSystem: false,
      createdBy: req.user._id
    });

    await SecurityLog.create({
      eventType: 'tip_generated',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `AI Tip generated in category: ${category}. ID: ${tip._id}`,
      status: 'success'
    });

    res.json({ success: true, tip });
  } catch (error) {
    console.error('Generate tip error:', error);
    res.status(500).json({ success: false, message: 'Server error generating cybersecurity tip' });
  }
});

// @route   POST /api/tips/:id/bookmark
// @desc    Toggle bookmark status for a tip
router.post('/bookmarks/toggle/:id', async (req, res) => {
  try {
    const tip = await Tip.findById(req.params.id);
    if (!tip) {
      return res.status(404).json({ success: false, message: 'Tip not found' });
    }

    const existing = await Bookmark.findOne({
      userId: req.user._id,
      type: 'tip',
      tipId: tip._id
    });

    if (existing) {
      await Bookmark.deleteOne({ _id: existing._id });
      return res.json({ success: true, bookmarked: false, message: 'Bookmark removed' });
    } else {
      await Bookmark.create({
        userId: req.user._id,
        type: 'tip',
        tipId: tip._id
      });
      return res.json({ success: true, bookmarked: true, message: 'Bookmark saved' });
    }
  } catch (error) {
    console.error('Bookmark toggle error:', error);
    res.status(500).json({ success: false, message: 'Server error toggling bookmark' });
  }
});

// @route   GET /api/tips/bookmarks
// @desc    Get all bookmarked tips for user
router.get('/bookmarks', async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user._id, type: 'tip' })
      .populate('tipId');
    
    // Filter out deleted tips if any
    const tips = bookmarks.map(b => b.tipId).filter(t => t !== null);
    res.json({ success: true, tips });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error fetching bookmarked tips' });
  }
});

// @route   DELETE /api/tips/:id
// @desc    Delete a user-created tip
router.delete('/:id', async (req, res) => {
  try {
    const tip = await Tip.findOne({ _id: req.params.id, createdBy: req.user._id });
    if (!tip) {
      return res.status(404).json({ success: false, message: 'Tip not found or not authorized to delete' });
    }

    await Tip.deleteOne({ _id: tip._id });
    // Clean up bookmarks linked to it
    await Bookmark.deleteMany({ tipId: tip._id });
    res.json({ success: true, message: 'Tip deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error deleting tip' });
  }
});

module.exports = router;
