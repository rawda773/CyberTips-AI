const express = require('express');
const Message = require('../models/Message');
const SecurityLog = require('../models/SecurityLog');
const { getAIResponse } = require('../config/openrouter');
const { protect, verify2FA } = require('../middleware/auth');
const { aiLimiter } = require('../middleware/rateLimit');

const SYSTEM_AI_INSTRUCTION = `You are CyberTips AI, a professional cybersecurity consultant and virtual operations center assistant. Read the user's question carefully and answer it directly. Explain the topic clearly, provide specific recommendations, and use practical examples when appropriate. Avoid generic template sections, filler phrases, or broad advice that does not directly address the question. If the question lacks necessary detail, ask a concise clarifying question.`;

// Helper: Generate a title from the first user message
const generateTitleFromMessage = (message) => {
  // Remove common question words and clean up the message
  const cleaned = message
    .replace(/^(how|what|where|when|why|can|should|do|does|is|are|will|would|could|might)\s+/i, '')
    .replace(/\?$/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim();

  // Take first 30-40 characters or until natural word boundary
  let title = cleaned.substring(0, 40);
  
  // Trim to last complete word
  const lastSpace = title.lastIndexOf(' ');
  if (lastSpace > 10) {
    title = title.substring(0, lastSpace);
  }
  
  // Capitalize first letter and each word
  title = title
    .split(' ')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
  
  return title || 'New Chat';
};

const router = express.Router();

router.use(protect);
router.use(verify2FA);

// @route   GET /api/chatbot/history
// @desc    Get unique chat threads for the logged-in user
router.get('/history', async (req, res) => {
  try {
    const chats = await Message.aggregate([
      { $match: { userId: req.user._id } },
      { $sort: { timestamp: -1 } },
      {
        $group: {
          _id: '$chatId',
          chatTitle: { $first: '$chatTitle' },
          lastUpdated: { $first: '$timestamp' },
          lastMessage: { $first: '$content' },
          messageCount: { $sum: 1 }
        }
      },
      { $sort: { lastUpdated: -1 } }
    ]);

    res.json({ success: true, chats });
  } catch (error) {
    console.error('Fetch chats error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching chat threads' });
  }
});

// @route   GET /api/chatbot/history/:chatId
// @desc    Get all messages in a specific chat thread
router.get('/history/:chatId', async (req, res) => {
  try {
    const messages = await Message.find({
      userId: req.user._id,
      chatId: req.params.chatId
    }).sort({ timestamp: 1 });

    res.json({ success: true, messages });
  } catch (error) {
    console.error('Fetch message history error:', error);
    res.status(500).json({ success: false, message: 'Server error fetching message history' });
  }
});

// @route   POST /api/chatbot/message
// @desc    Send a message and get AI response (REST fallback / alternative to sockets)
router.post('/message', aiLimiter, async (req, res) => {
  const { chatId, message, chatTitle } = req.body;

  if (!chatId || !message) {
    return res.status(400).json({ success: false, message: 'Please provide chatId and message' });
  }

  try {
    // Auto-generate title from first message if using default "New Chat"
    let finalTitle = chatTitle === 'New Chat' ? generateTitleFromMessage(message) : chatTitle;
    if (!finalTitle || finalTitle === 'New Chat') {
      finalTitle = 'New Chat';
    }
    
    // 1. Save user's message
    const userMsg = await Message.create({
      userId: req.user._id,
      chatId,
      chatTitle: finalTitle,
      role: 'user',
      content: message
    });

    // 2. Fetch full thread history to give context to AI
    const history = await Message.find({ chatId }).sort({ timestamp: 1 });
    const aiContext = history.map(msg => ({
      role: msg.role === 'assistant' ? 'assistant' : 'user',
      content: msg.content
    }));

    // Inject system instructions for consistent, high-quality cybersecurity assistant responses
    if (!aiContext.length || aiContext[0].role !== 'system') {
      aiContext.unshift({ role: 'system', content: SYSTEM_AI_INSTRUCTION });
    } else {
      aiContext[0] = { role: 'system', content: SYSTEM_AI_INSTRUCTION };
    }

    // 3. Request AI Response
    const aiResult = await getAIResponse(aiContext);

    // 4. Save AI's message
    const assistantMsg = await Message.create({
      userId: req.user._id,
      chatId,
      chatTitle: finalTitle,
      role: 'assistant',
      content: aiResult.content,
      tokensUsed: aiResult.tokensUsed,
      modelUsed: aiResult.model
    });

    // Log AI API usage
    await SecurityLog.create({
      eventType: 'ai_request',
      userId: req.user._id,
      email: req.user.email,
      ipAddress: req.ip,
      userAgent: req.headers['user-agent'],
      details: `AI Response generated. Tokens used: ${aiResult.tokensUsed}. Model: ${aiResult.model}`,
      status: 'success'
    });

    res.json({
      success: true,
      userMessage: userMsg,
      assistantMessage: assistantMsg
    });
  } catch (error) {
    console.error('Chat message processing error:', error);
    res.status(500).json({ success: false, message: 'Server error processing AI message' });
  }
});

// @route   POST /api/chatbot/history/:chatId/rename
// @desc    Rename a chat thread
router.post('/history/:chatId/rename', async (req, res) => {
  const { chatTitle } = req.body;
  if (!chatTitle) {
    return res.status(400).json({ success: false, message: 'chatTitle is required' });
  }

  try {
    await Message.updateMany(
      { userId: req.user._id, chatId: req.params.chatId },
      { $set: { chatTitle } }
    );

    res.json({ success: true, message: 'Chat title updated successfully' });
  } catch (error) {
    console.error('Rename chat thread error:', error);
    res.status(500).json({ success: false, message: 'Server error renaming chat thread' });
  }
});

// @route   DELETE /api/chatbot/history/:chatId
// @desc    Delete a chat thread
router.delete('/history/:chatId', async (req, res) => {
  try {
    const result = await Message.deleteMany({
      userId: req.user._id,
      chatId: req.params.chatId
    });

    res.json({
      success: true,
      message: `Chat thread deleted. Total messages removed: ${result.deletedCount}`
    });
  } catch (error) {
    console.error('Delete chat thread error:', error);
    res.status(500).json({ success: false, message: 'Server error deleting chat thread' });
  }
});

module.exports = router;
