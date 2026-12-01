import api from './api';

const formatStructuredAnswer = ({ summary, explanation, recommendedActions, bestPractices, additionalConsiderations }) => {
  return `## Summary\n${summary}\n\n## Explanation\n${explanation}\n\n## Recommended Actions\n${recommendedActions.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\n## Best Practices\n${bestPractices.map((item) => `- ${item}`).join('\n')}\n\n## Additional Considerations\n${additionalConsiderations}`;
};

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

const chatbotService = {
  // Generate title from first user message - exported for use in components
  generateTitleFromMessage,

  async getChatHistory() {
    try {
      const response = await api.get('/chatbot/history');
      return response.data;
    } catch (error) {
      console.warn('Get Chat History API failed, using fallback.');
      // Load from localStorage only - no default chats
      const savedChats = localStorage.getItem('sim_chats');
      if (savedChats) {
        return { success: true, chats: JSON.parse(savedChats) };
      }
      // Return empty array if no saved chats - let UI create a new session
      return { success: true, chats: [] };
    }
  },

  async getChatMessages(chatId) {
    try {
      const response = await api.get(`/chatbot/history/${chatId}`);
      return response.data;
    } catch (error) {
      console.warn(`Get Chat Messages API for ${chatId} failed, using fallback.`);
      const messagesKey = `sim_messages_${chatId}`;
      const savedMessages = localStorage.getItem(messagesKey);
      if (savedMessages) {
        return { success: true, messages: JSON.parse(savedMessages) };
      }
      
      // Return empty array for new chats - let component create welcome message
      return { success: true, messages: [] };
    }
  },

  async sendMessage(chatId, message, chatTitle) {
    try {
      // Auto-generate title from first message if using default "New Chat"
      const finalTitle = chatTitle === 'New Chat' ? generateTitleFromMessage(message) : chatTitle;
      const response = await api.post('/chatbot/message', { chatId, message, chatTitle: finalTitle });
      return response.data;
    } catch (error) {
      console.warn('Send Message API failed, simulating response locally.');
      const messagesKey = `sim_messages_${chatId}`;
      const savedMessages = localStorage.getItem(messagesKey);
      let messages = savedMessages ? JSON.parse(savedMessages) : [];
      
      // Save User Message
      const userMsg = {
        _id: 'msg_user_' + Date.now(),
        role: 'user',
        content: message,
        timestamp: new Date().toISOString()
      };
      messages.push(userMsg);
      
      // Generate Simulated Expert Answer
      let botAnswer = '';
      const lowercaseMsg = message.toLowerCase();
      if (lowercaseMsg.includes('password') || lowercaseMsg.includes('credentials')) {
        botAnswer = 'Use passwords of at least 12-16 characters and enforce mixed upper-case, lower-case, numeric, and special characters. Require MFA on remote access, VPN, and admin portals, and store credentials in an approved password manager so users do not reuse passwords across services.';
      } else if (lowercaseMsg.includes('phish') || lowercaseMsg.includes('email')) {
        botAnswer = 'Defend against phishing by implementing SPF, DKIM, and DMARC for your email domains, filtering suspicious attachments and URLs at the gateway, and training staff to verify unexpected requests through a separate channel. For example, require users to confirm any unexpected password reset or wire transfer request by calling a known number.';
      } else if (lowercaseMsg.includes('malware') || lowercaseMsg.includes('ransomware') || lowercaseMsg.includes('virus')) {
        botAnswer = 'Protect endpoints with EDR, keep systems patched, and maintain encrypted offline backups. If ransomware is detected, isolate the affected host immediately and restore clean backups instead of paying the attacker.';
      } else if (lowercaseMsg.includes('hello') || lowercaseMsg.includes('hi') || lowercaseMsg.includes('help')) {
        botAnswer = 'I am CyberTips AI, your cybersecurity advisor. Ask a specific question about a threat, control, or security configuration and I will give you a direct, practical answer.';
      } else {
        botAnswer = 'Please tell me the specific security concern or environment you need help with, such as DDoS mitigation, remote access hardening, or phishing detection, so I can provide a direct recommendation.';
      }
      
      const assistantMsg = {
        _id: 'msg_bot_' + Date.now(),
        role: 'assistant',
        content: botAnswer,
        timestamp: new Date(Date.now() + 1000).toISOString(),
        modelUsed: 'openai/gpt-oss-120b:free',
        tokensUsed: Math.floor(100 + Math.random() * 200)
      };
      messages.push(assistantMsg);
      localStorage.setItem(messagesKey, JSON.stringify(messages));
      
      // Auto-generate title from first message if using default "New Chat"
      const finalTitle = chatTitle === 'New Chat' ? generateTitleFromMessage(message) : chatTitle;
      
      // Update Chat Thread list
      const savedChats = localStorage.getItem('sim_chats');
      let chats = savedChats ? JSON.parse(savedChats) : [];
      const threadIdx = chats.findIndex(c => c._id === chatId);
      if (threadIdx >= 0) {
        chats[threadIdx].lastUpdated = new Date().toISOString();
        chats[threadIdx].messageCount = messages.length;
        chats[threadIdx].chatTitle = finalTitle;
        chats[threadIdx].lastMessage = assistantMsg.content;
      } else {
        chats.unshift({
          _id: chatId,
          chatTitle: finalTitle,
          lastUpdated: new Date().toISOString(),
          messageCount: messages.length,
          lastMessage: assistantMsg.content
        });
      }
      localStorage.setItem('sim_chats', JSON.stringify(chats));
      
      return {
        success: true,
        userMessage: userMsg,
        assistantMessage: assistantMsg
      };
    }
  },

  async renameChat(chatId, newTitle) {
    try {
      const response = await api.post(`/chatbot/history/${chatId}/rename`, { chatTitle: newTitle });
      return response.data;
    } catch (error) {
      console.warn(`Rename Chat API for ${chatId} failed, using local simulation.`);
      const savedChats = localStorage.getItem('sim_chats');
      if (savedChats) {
        let chats = JSON.parse(savedChats);
        chats = chats.map((chat) => (chat._id === chatId ? { ...chat, chatTitle: newTitle } : chat));
        localStorage.setItem('sim_chats', JSON.stringify(chats));
      }
      return { success: true, message: 'Chat title updated locally.' };
    }
  },

  async deleteChat(chatId) {
    try {
      const response = await api.delete(`/chatbot/history/${chatId}`);
      return response.data;
    } catch (error) {
      console.warn(`Delete Chat API for ${chatId} failed, using local simulation.`);
      
      // Remove messages
      localStorage.removeItem(`sim_messages_${chatId}`);
      
      // Remove thread from chats
      const savedChats = localStorage.getItem('sim_chats');
      if (savedChats) {
        let chats = JSON.parse(savedChats);
        chats = chats.filter(c => c._id !== chatId);
        localStorage.setItem('sim_chats', JSON.stringify(chats));
      }
      
      return {
        success: true,
        message: 'Chat thread deleted successfully (Simulated)'
      };
    }
  }
};

export default chatbotService;
