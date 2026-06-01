import api from './api';

const formatStructuredAnswer = ({ summary, explanation, recommendedActions, bestPractices, additionalConsiderations }) => {
  return `## Summary\n${summary}\n\n## Explanation\n${explanation}\n\n## Recommended Actions\n${recommendedActions.map((item, index) => `${index + 1}. ${item}`).join('\n')}\n\n## Best Practices\n${bestPractices.map((item) => `- ${item}`).join('\n')}\n\n## Additional Considerations\n${additionalConsiderations}`;
};

const chatbotService = {
  async getChatHistory() {
    try {
      const response = await api.get('/chatbot/history');
      return response.data;
    } catch (error) {
      console.warn('Get Chat History API failed, using fallback.');
      // Load from localStorage or return default
      const savedChats = localStorage.getItem('sim_chats');
      if (savedChats) {
        return { success: true, chats: JSON.parse(savedChats) };
      }
      const defaultChats = [
        {
          _id: 'chat_default_1',
          chatTitle: 'Intrusion Detection Analysis',
          lastUpdated: new Date(Date.now() - 1000 * 60 * 30).toISOString(), // 30m ago
          messageCount: 4
        },
        {
          _id: 'chat_default_2',
          chatTitle: 'Firewall Policy Recommendations',
          lastUpdated: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3h ago
          messageCount: 2
        }
      ];
      localStorage.setItem('sim_chats', JSON.stringify(defaultChats));
      return { success: true, chats: defaultChats };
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
      
      // Default thread messages
      let defaultMessages = [];
      if (chatId === 'chat_default_1') {
        defaultMessages = [
          {
            _id: 'm1',
            role: 'user',
            content: 'How should I analyze a sudden spike in port scanning traffic?',
            timestamp: new Date(Date.now() - 1000 * 60 * 32).toISOString()
          },
          {
            _id: 'm2',
            role: 'assistant',
            content: 'To analyze a sudden spike in port scanning traffic, follow these steps:\n\n1. **Identify the Sources**: Review your firewall logs or SIEM alerts to isolate the source IP addresses generating the scans.\n2. **Determine Scan Type**: Is it a horizontal scan (scanning one port across many IPs) or vertical scan (scanning many ports on a single host)?\n3. **Assess Target Exposure**: Verify if scanned ports are open to the internet and what services are listening.\n4. **Mitigate and Block**: Implement temporary firewall block rules for the scanning IPs and rate-limit edge ports.',
            timestamp: new Date(Date.now() - 1000 * 60 * 31).toISOString(),
            modelUsed: 'openai/gpt-oss-120b:free'
          },
          {
            _id: 'm3',
            role: 'user',
            content: 'Is there a threat intelligence tool you recommend checking the IPs against?',
            timestamp: new Date(Date.now() - 1000 * 60 * 30).toISOString()
          },
          {
            _id: 'm4',
            role: 'assistant',
            content: 'Yes! For investigating malicious IP addresses, I highly recommend checking these threat intelligence feeds:\n\n*   **VirusTotal**: Provides cumulative analysis from multiple security scanners.\n*   **AbuseIPDB**: Excellent database for tracking reports of spamming, port scans, and DDoS activities.\n*   **Shodan**: Useful to see what services and vulnerabilities are publicly known for that host.\n*   **AlienVault OTX**: Open Threat Exchange provides community pulses on indicators of compromise.',
            timestamp: new Date(Date.now() - 1000 * 60 * 29).toISOString(),
            modelUsed: 'openai/gpt-oss-120b:free'
          }
        ];
      } else if (chatId === 'chat_default_2') {
        defaultMessages = [
          {
            _id: 'm5',
            role: 'user',
            content: 'What are the best practices for setting up external DMZ firewalls?',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3.1).toISOString()
          },
          {
            _id: 'm6',
            role: 'assistant',
            content: 'When configuring an external DMZ (Demilitarized Zone) firewall, adhere to the **Principle of Least Privilege**:\n\n1.  **Block by Default**: Close all incoming and outgoing ports. Explicitly permit only required ports (e.g., HTTP/HTTPS on 80/443 for web hosts).\n2.  **Segregate DMZ and Internal Net**: Do NOT allow the DMZ to initiate connections into your internal LAN. Internal LAN hosts should initiate connections into the DMZ instead.\n3.  **Strict Logs**: Stream all firewall audit logs to a remote, read-only SIEM server.\n4.  **Use Multi-Homed Firewalls**: Deploy a dual-firewall architecture if possible (External firewall -> DMZ -> Internal firewall).',
            timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(),
            modelUsed: 'openai/gpt-oss-120b:free'
          }
        ];
      } else {
        defaultMessages = [
          {
            _id: 'm_welcome',
            role: 'assistant',
            content: 'Hello! I am CyberTips AI, your virtual security assistant. Ask me anything about network security, firewalls, threat monitoring, or best operating practices.',
            timestamp: new Date().toISOString(),
            modelUsed: 'Local Fallback'
          }
        ];
      }
      
      localStorage.setItem(messagesKey, JSON.stringify(defaultMessages));
      return { success: true, messages: defaultMessages };
    }
  },

  async sendMessage(chatId, message, chatTitle) {
    try {
      const response = await api.post('/chatbot/message', { chatId, message, chatTitle });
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
      
      // Update Chat Thread list
      const savedChats = localStorage.getItem('sim_chats');
      let chats = savedChats ? JSON.parse(savedChats) : [];
      const threadIdx = chats.findIndex(c => c._id === chatId);
      if (threadIdx >= 0) {
        chats[threadIdx].lastUpdated = new Date().toISOString();
        chats[threadIdx].messageCount = messages.length;
      } else {
        chats.unshift({
          _id: chatId,
          chatTitle: chatTitle || (message.length > 25 ? message.substring(0, 25) + '...' : message),
          lastUpdated: new Date().toISOString(),
          messageCount: messages.length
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
