const express = require('express');
const { randomUUID } = require('crypto');
const Tip = require('../models/Tip');
const AISettings = require('../models/AISettings');
const Bookmark = require('../models/Bookmark');
const SecurityLog = require('../models/SecurityLog');
const { getAIResponse } = require('../config/openrouter');
const { protect, verify2FA } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.use(protect);
router.use(verify2FA);

const CATEGORIES = [
  'Phishing Awareness',
  'Password Security',
  'Social Engineering',
  'Malware Protection',
  'Safe Browsing',
  'Email Security'
];

const normalizeText = (text) => {
  return (text || '')
    .toString()
    .toLowerCase()
    .replace(/[\p{P}$+<=>^`|~]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
};

const jaccardSimilarity = (a, b) => {
  const aWords = new Set(normalizeText(a).split(' ').filter(Boolean));
  const bWords = new Set(normalizeText(b).split(' ').filter(Boolean));
  if (aWords.size === 0 || bWords.size === 0) return 0;
  const intersection = [...aWords].filter((word) => bWords.has(word)).length;
  const union = new Set([...aWords, ...bWords]).size;
  return union === 0 ? 0 : intersection / union;
};

const buildTipPrompt = (selectedCategory, recentTips, systemInstruction) => {
  const titles = recentTips.map((tip) => tip.title).filter(Boolean);
  const examples = recentTips.slice(0, 5).map((tip, idx) => `${idx + 1}. [${tip.category}] ${tip.title} - ${tip.description}`);
  const categoriesList = CATEGORIES.join(', ');
  const instructionText = systemInstruction || 'You are a cybersecurity expert generating unique training tips that avoid duplication with previous content.';

  return [
    {
      role: 'system',
      content: instructionText
    },
    {
      role: 'system',
      content: 'Generate a completely new cybersecurity tip that is different from all previously generated tips. Do not repeat titles, wording, examples, or advice that already exists in the database.'
    },
    {
      role: 'user',
      content: `Category: ${selectedCategory}

Existing tip titles: ${titles.length ? titles.join('; ') : 'None'}

Recent generated tip summaries:
${examples.length ? examples.join('\n') : 'None'}

Output ONLY a valid JSON object with the fields title, description, category, and generatedAt. The title must be unique, and the description must not duplicate or reuse phrasing from existing tips. Use the requested category exactly as provided. Categories available: ${categoriesList}.

Example output format:
{
  "title": "Short Descriptive Title",
  "description": "Clear explanation of the threat and how to protect against it.",
  "category": "${selectedCategory}",
  "generatedAt": "2026-06-01T00:00:00.000Z"
}`
    }
  ];
};

const parseAIJson = (content) => {
  let clean = content?.toString().trim() || '';
  if (clean.startsWith('```json')) {
    clean = clean.slice(7).trim();
  }
  if (clean.endsWith('```')) {
    clean = clean.slice(0, -3).trim();
  }

  const jsonMatch = clean.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    clean = jsonMatch[0];
  }

  try {
    return JSON.parse(clean);
  } catch (error) {
    const titleMatch = clean.match(/"title"\s*:\s*"([^"]+)"/i);
    const descriptionMatch = clean.match(/"description"\s*:\s*"([^"]+)"/i);
    const categoryMatch = clean.match(/"category"\s*:\s*"([^"]+)"/i);
    const generatedAtMatch = clean.match(/"generatedAt"\s*:\s*"([^"]+)"/i);

    if (titleMatch && descriptionMatch) {
      return {
        title: titleMatch[1],
        description: descriptionMatch[1],
        category: categoryMatch?.[1],
        generatedAt: generatedAtMatch?.[1]
      };
    }
    throw new Error('Could not parse AI JSON output');
  }
};

const isDuplicateTip = (candidate, existingTips) => {
  if (!candidate || !candidate.title || !candidate.description) {
    return true;
  }

  const candidateTitle = normalizeText(candidate.title);
  const candidateDescription = normalizeText(candidate.description);
  const combinedCandidate = `${candidateTitle} ${candidateDescription}`;

  for (const tip of existingTips) {
    const existingTitle = normalizeText(tip.title);
    const existingDescription = normalizeText(tip.description);
    const combinedExisting = `${existingTitle} ${existingDescription}`;

    if (candidateTitle === existingTitle) {
      return true;
    }
    if (candidateDescription === existingDescription) {
      return true;
    }

    if (jaccardSimilarity(candidateTitle, existingTitle) >= 0.7) {
      return true;
    }
    if (jaccardSimilarity(candidateDescription, existingDescription) >= 0.7) {
      return true;
    }
    if (jaccardSimilarity(combinedCandidate, combinedExisting) >= 0.65) {
      return true;
    }
  }

  return false;
};

const resolveAISettings = async () => {
  const settings = await AISettings.findOne().select('+apiKey').lean();
  if (!settings || !settings.enabled) {
    return null;
  }

  return {
    apiKey: settings.apiKey || undefined,
    model: settings.model || undefined,
    temperature: Number(settings.temperature) || undefined,
    maxTokens: Number(settings.maxTokens) || undefined,
    timeout: Number(settings.timeout) || undefined,
    systemInstruction: settings.systemInstruction || undefined
  };
};

const createUniqueTip = async (selectedCategory, recentTips, userId = null) => {
  const aiSettings = await resolveAISettings();
  const prompt = buildTipPrompt(selectedCategory, recentTips, aiSettings?.systemInstruction);
  const aiConfig = await resolveAISettings();
  let attempts = 0;
  let parsedTip = null;

  while (attempts < 4) {
    attempts += 1;
    try {
      const aiResult = await getAIResponse(prompt, aiConfig || {});
      parsedTip = parseAIJson(aiResult.content);

      if (!parsedTip || !parsedTip.title || !parsedTip.description) {
        throw new Error('AI response missing required title or description');
      }

      parsedTip.category = parsedTip.category || selectedCategory;
      parsedTip.generatedAt = parsedTip.generatedAt || new Date().toISOString();

      if (parsedTip.category !== selectedCategory) {
        parsedTip.category = selectedCategory;
      }

      if (isDuplicateTip(parsedTip, recentTips)) {
        console.warn(`[TIPS GENERATOR] Attempt ${attempts} produced duplicate or highly similar tip. Retrying.`);
        continue;
      }

      return await Tip.create({
        uuid: randomUUID(),
        title: parsedTip.title,
        description: parsedTip.description,
        category: selectedCategory,
        generatedAt: new Date(parsedTip.generatedAt),
        isSystem: false,
        createdBy: userId
      });
    } catch (error) {
      if (attempts >= 4) {
        throw error;
      }
    }
  }

  return null;
};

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
router.post('/generate', aiLimiter, async (req, res) => {
  let { category } = req.body;
  const recentTips = await Tip.find({}).sort({ createdAt: -1 }).limit(30).lean();
  const latestTip = recentTips[0];

  if (!category || !CATEGORIES.includes(category)) {
    const lastIndex = latestTip ? CATEGORIES.findIndex((item) => item === latestTip.category) : -1;
    category = CATEGORIES[(lastIndex + 1) % CATEGORIES.length];
  }

  const selectedCategory = category;

  try {
    const tip = await createUniqueTip(selectedCategory, recentTips, req.user._id);
    if (!tip) {
      return res.status(500).json({ success: false, message: 'Unable to generate a unique tip. Please try again shortly.' });
    }

    await SecurityLog.create({
      eventType: 'tip_generated',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `AI Tip generated in category: ${selectedCategory}. ID: ${tip._id}`,
      status: 'success'
    });

    return res.json({ success: true, tip });
  } catch (error) {
    console.error('Generate tip error:', error);
    return res.status(500).json({ success: false, message: 'Unable to generate a unique tip. Please try again shortly.' });
  }
});

// @route   POST /api/tips/seed
// @desc    Seed AI tip categories when the knowledge center is empty or low
router.post('/seed', aiLimiter, async (req, res) => {
  let { category } = req.body || {};
  const recentTips = await Tip.find({}).sort({ createdAt: -1 }).limit(30).lean();
  const latestTip = recentTips[0];

  if (!category || !CATEGORIES.includes(category)) {
    const lastIndex = latestTip ? CATEGORIES.findIndex((item) => item === latestTip.category) : -1;
    category = CATEGORIES[(lastIndex + 1) % CATEGORIES.length];
  }

  const selectedCategory = category;
  const existingCount = await Tip.countDocuments({ category: selectedCategory });
  if (existingCount >= 4) {
    return res.json({ success: true, message: 'Category already has enough tips to display.', seeded: false });
  }

  const seeds = [];
  const seedTarget = Math.min(3, 4 - existingCount);

  for (let i = 0; i < seedTarget; i += 1) {
    try {
      const tip = await createUniqueTip(selectedCategory, [...recentTips, ...seeds], req.user._id);
      if (!tip) {
        break;
      }
      seeds.push(tip);
    } catch (error) {
      break;
    }
  }

  if (seeds.length === 0) {
    return res.status(500).json({ success: false, message: 'Unable to seed tips at this time.' });
  }

  return res.json({ success: true, message: 'AI knowledge center seeded successfully.', seeded: true, seeds });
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
        tipId: tip._id,
        metadata: {
          title: tip.title,
          description: tip.description,
          category: tip.category,
          url: '',
          summary: tip.description,
          source: 'Cybersecurity Tip',
          by: req.user.email || '',
          score: 0,
          time: Math.floor(new Date(tip.createdAt).getTime() / 1000),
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

// @route   GET /api/tips/bookmarks
// @desc    Get all bookmarked tips for user
router.get('/bookmarks', async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ userId: req.user._id, type: 'tip' })
      .populate('tipId');
    
    const tips = bookmarks.map((b) => {
      const snapshot = b.metadata || {};
      const tip = b.tipId;
      return {
        _id: tip?._id || b.tipId,
        bookmarkId: b._id,
        type: 'tip',
        title: snapshot.title || tip?.title || '',
        description: snapshot.description || tip?.description || '',
        category: snapshot.category || tip?.category || '',
        createdAt: snapshot.time ? new Date(snapshot.time * 1000).toISOString() : tip?.createdAt,
        bookmarkedAt: b.bookmarkedAt,
      };
    });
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
