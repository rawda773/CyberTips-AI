import { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import { FiMessageSquare, FiSend, FiTrash2, FiPlus, FiTerminal, FiCpu, FiUser } from 'react-icons/fi';
import chatbotService from '../../services/chatbot';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const CHAT_HISTORY_KEY = 'sim_chats';

const renderInlineMarkdown = (text) => {
  if (!text) return text;

  const tokens = text.split(/(`[^`]*`|\*\*[^*]+\*\*|__[^_]+__)/g).filter(Boolean);
  return tokens.map((token, idx) => {
    if (/^\*\*[^*]+\*\*$/.test(token)) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (/^__[^_]+__$/.test(token)) {
      return <strong key={idx}>{token.slice(2, -2)}</strong>;
    }
    if (/^`[^`]+`$/.test(token)) {
      return (
        <code key={idx} className="font-mono text-cyber-purple bg-white/5 px-1 py-0.5 rounded-sm">
          {token.slice(1, -1)}
        </code>
      );
    }
    return token;
  });
};

const renderChatMessage = (content) => {
  if (!content) return null;

  const lines = content.split('\n');
  const elements = [];
  let currentList = null;

  const flushList = () => {
    if (!currentList) return;
    elements.push(
      <div key={`list-${elements.length}`} className="mb-3 pl-4 border-l border-white/10">
        {currentList.items}
      </div>
    );
    currentList = null;
  };

  lines.forEach((line, index) => {
    const trimmed = line.replace(/\r$/, '');
    if (!trimmed.trim()) {
      flushList();
      elements.push(<div key={`spacer-${index}`} className="h-2" />);
      return;
    }

    const headingMatch = trimmed.match(/^#{1,6}\s+(.*)$/);
    const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
    const bulletMatch = trimmed.match(/^[-*+]\s+(.*)$/);

    if (headingMatch) {
      flushList();
      elements.push(
        <p key={`heading-${index}`} className="text-[11px] font-semibold uppercase tracking-wider text-cyber-text mb-2">
          {headingMatch[1]}
        </p>
      );
      return;
    }

    if (orderedMatch || bulletMatch) {
      const itemText = orderedMatch ? orderedMatch[2] : bulletMatch[1];
      if (!currentList) {
        currentList = { items: [], ordered: Boolean(orderedMatch) };
      }
      currentList.items.push(
        <div key={`item-${index}`} className="flex gap-2 mb-2 last:mb-0">
          <span className="font-semibold text-cyber-purple">
            {orderedMatch ? `${orderedMatch[1]}.` : '•'}
          </span>
          <span className="whitespace-pre-wrap">{renderInlineMarkdown(itemText)}</span>
        </div>
      );
      return;
    }

    flushList();
    elements.push(
      <p key={`para-${index}`} className="mb-2 last:mb-0 whitespace-pre-wrap">
        {renderInlineMarkdown(trimmed)}
      </p>
    );
  });

  flushList();
  return elements;
};

const getSavedChats = () => {
  try {
    return JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) || '[]');
  } catch {
    return [];
  }
};

const saveChats = (chats) => {
  localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(chats));
};

const createWelcomeMessages = (chatId) => [
  {
    _id: `m_welcome_${chatId}`,
    role: 'assistant',
    content:
      'Hello! I am CyberTips AI, your virtual security advisor. Ask me to audit firewall policies, assess incident response steps, or recommend hardening controls for your network.',
    timestamp: new Date().toISOString(),
    modelUsed: 'Local Fallback'
  }
];

const Chatbot = () => {
  const location = useLocation();
  const { addNotification } = useNotification();
  
  const [history, setHistory] = useState([]);
  const [activeChatId, setActiveChatId] = useState('');
  const [messages, setMessages] = useState([]);
  const [inputVal, setInputVal] = useState('');
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  
  const messagesEndRef = useRef(null);

  // Load chat history on mount
  const fetchHistory = async (autoSelectId = '') => {
    try {
      const data = await chatbotService.getChatHistory();
      if (data.success) {
        setHistory(data.chats);
        
        if (autoSelectId) {
          setActiveChatId(autoSelectId);
        } else if (data.chats.length > 0 && !activeChatId) {
          setActiveChatId(data.chats[0]._id);
        } else if (data.chats.length === 0) {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error(err);
      const savedChats = getSavedChats();
      setHistory(savedChats);
      if (!activeChatId) {
        if (savedChats.length > 0) {
          setActiveChatId(savedChats[0]._id);
        } else {
          handleNewChat();
        }
      }
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  // Monitor location state triggers (e.g. from Dashboard Quick Action)
  useEffect(() => {
    if (location.state?.createNew) {
      handleNewChat();
      // Clear location state so we don't trigger recursively
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  // Load messages whenever activeChatId changes
  useEffect(() => {
    if (!activeChatId) return;

    const fetchMessages = async () => {
      setLoadingMessages(true);
      try {
        const data = await chatbotService.getChatMessages(activeChatId);
        if (data.success) {
          if (!data.messages?.length) {
            const welcomeMessages = createWelcomeMessages(activeChatId);
            setMessages(welcomeMessages);
            localStorage.setItem(`sim_messages_${activeChatId}`, JSON.stringify(welcomeMessages));
          } else {
            setMessages(data.messages);
          }
        }
      } catch (err) {
        console.error(err);
        const fallbackMessages = createWelcomeMessages(activeChatId);
        setMessages(fallbackMessages);
        localStorage.setItem(`sim_messages_${activeChatId}`, JSON.stringify(fallbackMessages));
      } finally {
        setLoadingMessages(false);
      }
    };
    
    fetchMessages();
  }, [activeChatId]);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  const handleNewChat = () => {
    const newId = 'chat_' + Date.now();
    const welcomeMessages = createWelcomeMessages(newId);

    setActiveChatId(newId);
    setMessages(welcomeMessages);

    const newThread = {
      _id: newId,
      chatTitle: 'New Chat',
      lastUpdated: new Date().toISOString(),
      messageCount: welcomeMessages.length
    };

    setHistory((prev) => [newThread, ...prev.filter((chat) => chat._id !== newId)]);

    const savedChats = getSavedChats();
    saveChats([newThread, ...savedChats.filter((chat) => chat._id !== newId)]);
    localStorage.setItem(`sim_messages_${newId}`, JSON.stringify(welcomeMessages));
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!inputVal.trim() || sending) return;

    const currentMsgText = inputVal.trim();
    setInputVal('');
    setSending(true);

    // Append user message instantly
    const tempUserMsg = {
      _id: 'user_msg_temp_' + Date.now(),
      role: 'user',
      content: currentMsgText,
      timestamp: new Date().toISOString()
    };
    setMessages(prev => [...prev, tempUserMsg]);

    try {
      const data = await chatbotService.sendMessage(activeChatId, currentMsgText, 'Security Audit Session');
      if (data.success) {
        // Replace user message and append assistant response
        setMessages(prev => 
          prev.filter(m => !m._id.startsWith('user_msg_temp_')).concat(data.userMessage, data.assistantMessage)
        );
        // Refresh history list to update counts/titles
        fetchHistory(activeChatId);
      }
    } catch (err) {
      addNotification('Failure', err.message || 'AI message failed to send.', 'danger');
    } finally {
      setSending(false);
    }
  };

  const handleDeleteThread = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Confirm permanent deletion of this security audit chat?')) return;

    try {
      const data = await chatbotService.deleteChat(id);
      if (data.success) {
        addNotification('Thread Deleted', data.message, 'success');
        setHistory(prev => prev.filter(c => c._id !== id));
        if (activeChatId === id) {
          setActiveChatId('');
          setMessages([]);
        }
      }
    } catch (err) {
      addNotification('Deletion error', err.message, 'danger');
    }
  };

  return (
    <div className="flex h-[80vh] rounded-2xl border border-white/5 chatbot-dark-bg font-sans text-left shadow-2xl relative">
      
      {/* 1. History Sidebar */}
      <div className="w-64 border-r border-white/5 flex flex-col justify-between bg-cyber-sec/30">
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-white/5">
          <button
            onClick={handleNewChat}
            className="w-full py-2.5 rounded-xl border border-dashed border-cyber-purple/40 hover:border-cyber-purple hover:bg-cyber-purple/5 text-cyber-purple font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" /> New Chat
          </button>
        </div>

        {/* Sidebar List */}
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 no-scrollbar">
          {loadingHistory ? (
            <div className="py-12 flex justify-center"><Spinner size="sm" /></div>
          ) : history.length === 0 ? (
            <span className="text-[10px] text-cyber-muted text-center py-10">No chats available.</span>
          ) : (
            history.map((chat) => (
              <div
                key={chat._id}
                onClick={() => setActiveChatId(chat._id)}
                className={`p-3 rounded-xl flex items-center justify-between gap-3 group transition-all cursor-pointer border ${
                  activeChatId === chat._id
                    ? 'bg-cyber-purple/10 border-cyber-purple/20 text-cyber-purple'
                    : 'border-transparent text-cyber-muted hover:text-cyber-text hover:bg-white/5'
                }`}
              >
                <div className="flex items-center gap-2.5 overflow-hidden">
                  <FiMessageSquare className="w-4 h-4 flex-shrink-0" />
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-xs font-semibold truncate leading-tight">{chat.chatTitle}</span>
                    <span className="text-[9px] text-cyber-muted mt-0.5 font-mono">{chat.messageCount || 0} signals</span>
                  </div>
                </div>
                <button
                  onClick={(e) => handleDeleteThread(chat._id, e)}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-cyber-danger/10 hover:text-cyber-danger rounded text-cyber-muted transition-all cursor-pointer"
                  title="Delete audit log"
                >
                  <FiTrash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* 2. Chat Area */}
      <div className="flex-1 flex flex-col justify-between bg-cyber-bg/40">
        
        {/* Active Chat Header */}
        <div className="h-14 border-b border-white/5 px-6 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <FiTerminal className="text-cyber-purple w-4.5 h-4.5" />
            <span className="font-mono text-xs font-bold text-cyber-text uppercase tracking-wider">
              CYBERTIPS AI
            </span>
          </div>
          <div className="text-[10px] text-cyber-muted font-mono flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-cyber-success animate-ping" />
            Online • Secure Connection
          </div>
        </div>

        {/* Message Container */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 no-scrollbar">
          {loadingMessages ? (
            <div className="h-full flex items-center justify-center"><Spinner size="md" color="purple" /></div>
          ) : (
            <>
              {messages.map((msg) => {
                const isAssistant = msg.role === 'assistant';
                
                return (
                  <div
                    key={msg._id}
                    className={`flex items-start gap-4 ${isAssistant ? 'justify-start' : 'justify-end'}`}
                  >
                    {/* Assistant Profile Icon */}
                    {isAssistant && (
                      <div className="w-8 h-8 rounded-lg bg-cyber-purple/15 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple flex-shrink-0">
                        <FiCpu className="w-4 h-4" />
                      </div>
                    )}

                    <div className="flex flex-col gap-1 max-w-[75%]">
                      {/* Message Bubble */}
                      <div
                        className={`p-4 rounded-2xl text-xs leading-relaxed border ${
                          isAssistant
                            ? 'bg-cyber-sec/45 border-white/5 text-cyber-text'
                            : 'bg-cyber-purple/10 border-cyber-purple/20 text-cyber-text'
                        }`}
                      >
                        {renderChatMessage(msg.content)}
                      </div>
                    </div>

                    {/* User Icon */}
                    {!isAssistant && (
                      <div className="w-8 h-8 rounded-lg bg-cyber-card border border-white/10 flex items-center justify-center text-cyber-muted flex-shrink-0">
                        <FiUser className="w-4 h-4" />
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Bouncing Dots Loader */}
              {sending && (
                <div className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-lg bg-cyber-purple/15 border border-cyber-purple/20 flex items-center justify-center text-cyber-purple flex-shrink-0">
                    <FiCpu className="w-4 h-4 animate-spin [animation-duration:3s]" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="px-4 py-3.5 rounded-2xl bg-cyber-sec/45 border border-white/5 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-cyber-purple rounded-full animate-bounce [animation-delay:0.1s]" />
                      <span className="w-1.5 h-1.5 bg-cyber-purple rounded-full animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 bg-cyber-purple rounded-full animate-bounce [animation-delay:0.3s]" />
                    </div>
                  </div>
                </div>
              )}
              
              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Input Form */}
        <form onSubmit={handleSendMessage} className="p-4 border-t border-white/5 flex gap-2">
          <input
            type="text"
            required
            disabled={!activeChatId || sending}
            placeholder={activeChatId ? "Ask AI copilot to write configs, audit code, or explain threats..." : "Initialize chat thread..."}
            value={inputVal}
            onChange={(e) => setInputVal(e.target.value)}
            className="flex-1 px-4 py-3 rounded-xl bg-cyber-bg/50 border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={!inputVal.trim() || sending || !activeChatId}
            className="p-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white transition-all disabled:opacity-50 cursor-pointer flex-shrink-0"
            title="Dispatch query"
          >
            <FiSend className="w-4.5 h-4.5" />
          </button>
        </form>
      </div>
    </div>
  );
};

export default Chatbot;
