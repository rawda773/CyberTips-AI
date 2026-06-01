const jwt = require('jsonwebtoken');
const User = require('../models/User');
const Message = require('../models/Message');
const SecurityLog = require('../models/SecurityLog');
const { getAIResponse } = require('../config/openrouter');

const SYSTEM_AI_INSTRUCTION = `You are CyberTips AI, a professional cybersecurity consultant and virtual operations center assistant. Read the user's question carefully and answer it directly. Explain the topic clearly, provide specific recommendations, and use practical examples when appropriate. Avoid generic template sections, filler phrases, or broad advice that does not directly address the question. If the question lacks necessary detail, ask a concise clarifying question.`;

module.exports = (io) => {
  // Authentication Middleware for Sockets
  io.use(async (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error('Authentication error: Token missing'));
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'cybertips_jwt_secret_key_88442211');
      
      // Ensure the token is fully verified (2FA completed)
      if (!decoded.is2faVerified) {
        return next(new Error('Authentication error: 2FA required'));
      }

      const user = await User.findById(decoded.id);
      if (!user || user.status === 'suspended') {
        return next(new Error('Authentication error: User suspended or not found'));
      }

      socket.user = user;
      next();
    } catch (err) {
      return next(new Error('Authentication error: Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[SOCKET] User connected: ${socket.user.name} (${socket.id})`);

    // User joins a specific chat room
    socket.on('join_room', ({ chatId }) => {
      socket.join(chatId);
      console.log(`[SOCKET] User ${socket.user.name} joined room ${chatId}`);
    });

    // Real-time message receiver
    socket.on('send_message', async ({ chatId, message, chatTitle }) => {
      try {
        // Emit typing status back to client
        socket.to(chatId).emit('typing', { chatId, isTyping: true });
        socket.emit('typing', { chatId, isTyping: true });

        // Save User Message
        const userMsg = await Message.create({
          userId: socket.user._id,
          chatId,
          chatTitle: chatTitle || 'New Chat',
          role: 'user',
          content: message
        });

        // Broadcast user message to other client screens if multiple logged in
        socket.to(chatId).emit('message_received', userMsg);

        // Fetch thread history
        const history = await Message.find({ chatId }).sort({ timestamp: 1 });
        const aiContext = history.map(msg => ({
          role: msg.role === 'assistant' ? 'assistant' : 'user',
          content: msg.content
        }));

        if (aiContext.length === 1) {
          aiContext.unshift({ role: 'system', content: SYSTEM_AI_INSTRUCTION });
        } else {
          aiContext[0] = { role: 'system', content: SYSTEM_AI_INSTRUCTION };
        }

        // Call AI
        const aiResult = await getAIResponse(aiContext);

        // Save Assistant Message
        const assistantMsg = await Message.create({
          userId: socket.user._id,
          chatId,
          chatTitle: chatTitle || 'New Chat',
          role: 'assistant',
          content: aiResult.content,
          tokensUsed: aiResult.tokensUsed,
          modelUsed: aiResult.model
        });

        // Log AI request
        await SecurityLog.create({
          eventType: 'ai_request_socket',
          userId: socket.user._id,
          email: socket.user.email,
          ipAddress: socket.handshake.address,
          userAgent: socket.handshake.headers['user-agent'] || 'Socket.IO Client',
          details: `AI Response generated via Socket. Tokens: ${aiResult.tokensUsed}`,
          status: 'success'
        });

        // Turn off typing indicator
        socket.to(chatId).emit('typing', { chatId, isTyping: false });
        socket.emit('typing', { chatId, isTyping: false });

        // Emit completed message
        io.to(chatId).emit('message_received', assistantMsg);
      } catch (err) {
        console.error('[SOCKET ERROR] Message processing failed:', err.message);
        socket.emit('typing', { chatId, isTyping: false });
        socket.emit('error_message', { message: 'Failed to process AI response' });
      }
    });

    socket.on('disconnect', () => {
      console.log(`[SOCKET] User disconnected: ${socket.user.name}`);
    });
  });
};
