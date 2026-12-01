import { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { FiMessageSquare, FiSend, FiTrash2, FiPlus, FiTerminal, FiCpu, FiUser, FiSearch, FiEdit2, FiMenu, FiArrowLeft } from 'react-icons/fi';
import { FiStar } from 'react-icons/fi';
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

const renderCodeBlock = (language, code, key) => (
  <pre key={key} className="mb-4 overflow-x-auto rounded-2xl bg-cyber-card border border-white/10 p-3 text-[12px] leading-6">
    <code className={`font-mono ${language ? `language-${language}` : ''}`}>
      {code}
    </code>
  </pre>
);

const renderChatMessage = (content) => {
  if (!content) return null;

  const codeBlockRegex = /```(\w*)\n([\s\S]*?)```/g;
  const parts = [];
  let lastIndex = 0;
  let match;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      parts.push({ type: 'text', value: content.slice(lastIndex, match.index) });
    }
    parts.push({ type: 'code', lang: match[1], value: match[2] });
    lastIndex = codeBlockRegex.lastIndex;
  }

  if (lastIndex < content.length) {
    parts.push({ type: 'text', value: content.slice(lastIndex) });
  }

  const rendered = [];
  let partIndex = 0;

  const renderTextSegment = (text) => {
    const lines = text.split('\n');
    let currentList = null;

    const flushList = () => {
      if (!currentList) return;
      rendered.push(
        <div key={`list-${rendered.length}`} className="mb-3 pl-4 border-l border-white/10">
          {currentList.items}
        </div>
      );
      currentList = null;
    };

    lines.forEach((line, index) => {
      const trimmed = line.replace(/\r$/, '');
      if (!trimmed.trim()) {
        flushList();
        rendered.push(<div key={`spacer-${rendered.length}`} className="h-2" />);
        return;
      }

      const headingMatch = trimmed.match(/^#{1,6}\s+(.*)$/);
      const orderedMatch = trimmed.match(/^(\d+)\.\s+(.*)$/);
      const bulletMatch = trimmed.match(/^[-*+]\s+(.*)$/);

      if (headingMatch) {
        flushList();
        rendered.push(
          <p key={`heading-${rendered.length}`} className="text-[11px] font-semibold uppercase tracking-wider text-cyber-text mb-2">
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
          <div key={`item-${rendered.length}-${index}`} className="flex gap-2 mb-2 last:mb-0">
            <span className="font-semibold text-cyber-purple">
              {orderedMatch ? `${orderedMatch[1]}.` : '•'}
            </span>
            <span className="whitespace-pre-wrap">{renderInlineMarkdown(itemText)}</span>
          </div>
        );
        return;
      }

      flushList();
      rendered.push(
        <p key={`para-${rendered.length}`} className="mb-2 last:mb-0 whitespace-pre-wrap">
          {renderInlineMarkdown(trimmed)}
        </p>
      );
    });

    flushList();
  };

  parts.forEach((part) => {
    if (part.type === 'code') {
      rendered.push(renderCodeBlock(part.lang, part.value, `code-${partIndex}`));
    } else {
      renderTextSegment(part.value);
    }
    partIndex += 1;
  });

  return rendered;
};

const getSavedChats = () => {
  try {
    const chats = JSON.parse(localStorage.getItem(CHAT_HISTORY_KEY) || '[]');
    return chats.map((chat) => {
      if (chat.lastMessage) return chat;
      const messagesKey = `sim_messages_${chat._id}`;
      const savedMessages = localStorage.getItem(messagesKey);
      if (savedMessages) {
        const parsed = JSON.parse(savedMessages);
        const lastMessage = parsed.length ? parsed[parsed.length - 1].content : undefined;
        return { ...chat, lastMessage: lastMessage || '' };
      }
      return { ...chat, lastMessage: '' };
    });
  } catch {
    return [];
  }
};

const saveChats = (chats) => {
  localStorage.setItem(CHAT_HISTORY_KEY, JSON.stringify(chats));
};

const truncateText = (text, length = 50) => {
  if (!text) return '';
  return text.length <= length ? text : `${text.slice(0, length).trimEnd()}...`;
};

const WELCOME_MESSAGE = {
  _id: 'm_welcome_static',
  role: 'assistant',
  content: 'How can I help you today?',
  timestamp: new Date().toISOString(),
  modelUsed: 'Local Fallback'
};

const createWelcomeMessages = (chatId) => [
  {
    _id: `m_welcome_${chatId}`,
    role: 'assistant',
    content: WELCOME_MESSAGE.content,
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
  const [isTemporaryChat, setIsTemporaryChat] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  const messagesEndRef = useRef(null);

  // Load chat history on mount
  const fetchHistory = async (autoSelectId = '') => {
    try {
      const data = await chatbotService.getChatHistory();
      if (data.success) {
        setHistory(data.chats);
        
        // Auto-select the most recent chat if available
        if (autoSelectId) {
          setActiveChatId(autoSelectId);
          setIsTemporaryChat(false);
        } else if (data.chats && data.chats.length > 0 && !activeChatId) {
          // Load the most recent (first in sorted list by lastUpdated descending)
          setActiveChatId(data.chats[0]._id);
          setIsTemporaryChat(false);
        } else if ((!data.chats || data.chats.length === 0) && !activeChatId) {
          // No previous conversations; show welcome screen immediately without saving
          handleNewChat();
        }
      }
    } catch (err) {
      console.error(err);
      const savedChats = getSavedChats();
      setHistory(savedChats);
      if (!activeChatId) {
        if (savedChats && savedChats.length > 0) {
          // Load the most recent conversation
          setActiveChatId(savedChats[0]._id);
          setIsTemporaryChat(false);
        } else {
          // No saved chats; show welcome screen immediately without saving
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

  const filteredHistory = useMemo(() => {
    if (!searchQuery.trim()) return history;
    const query = searchQuery.toLowerCase();
    return history.filter((chat) =>
      chat.chatTitle.toLowerCase().includes(query) ||
      (chat.lastMessage && chat.lastMessage.toLowerCase().includes(query))
    );
  }, [history, searchQuery]);

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  };

  const getLastUserMessage = () => {
    const reversed = [...messages].reverse();
    return reversed.find((msg) => msg.role === 'user')?.content || '';
  };

  const copyResponse = async (text) => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      addNotification('Copied', 'Assistant response copied to clipboard.', 'success');
    } catch (error) {
      addNotification('Copy failed', 'Unable to copy response.', 'danger');
    }
  };

  const handleRegenerate = async () => {
    const lastUserText = getLastUserMessage();
    if (!lastUserText) {
      addNotification('Unable to regenerate', 'No prior user message found.', 'danger');
      return;
    }

    setSending(true);
    try {
      const currentChat = history.find((c) => c._id === activeChatId);
      const chatTitleToSend = currentChat ? currentChat.chatTitle : 'New Chat';
      const data = await chatbotService.sendMessage(activeChatId, lastUserText, chatTitleToSend);
      if (data.success) {
        setMessages((prev) => prev.concat(data.userMessage, data.assistantMessage));
        fetchHistory(activeChatId);
      }
    } catch (err) {
      addNotification('Regenerate failed', err.message || 'Unable to regenerate response.', 'danger');
    } finally {
      setSending(false);
    }
  };

  const handleRenameThread = async (chat, e) => {
    e.stopPropagation();
    const newTitle = window.prompt('Rename conversation', chat.chatTitle || '');
    if (!newTitle || newTitle.trim() === '' || newTitle.trim() === chat.chatTitle) return;
    const trimmedTitle = newTitle.trim();

    try {
      await chatbotService.renameChat(chat._id, trimmedTitle);
      setHistory((prev) => prev.map((item) => item._id === chat._id ? { ...item, chatTitle: trimmedTitle } : item));
      if (activeChatId === chat._id) {
        setHistory((prev) => prev);
      }
    } catch (err) {
      addNotification('Rename failed', err.message || 'Unable to rename conversation.', 'danger');
    }
  };

  const selectChat = (chatId) => {
    setActiveChatId(chatId);
    setIsTemporaryChat(false);
    setSidebarOpen(false);
  };

  // Load messages whenever activeChatId changes
  useEffect(() => {
    if (!activeChatId) return;

    const fetchMessages = async () => {
      setLoadingMessages(true);
      try {
        // For temporary chats, just show welcome message without fetching
        if (isTemporaryChat) {
          setMessages([]);
          setLoadingMessages(false);
          return;
        }

        const data = await chatbotService.getChatMessages(activeChatId);
        if (data.success) {
          if (!data.messages || data.messages.length === 0) {
            setMessages([]);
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
  }, [activeChatId, isTemporaryChat]);

  // Auto scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sending]);

  const handleNewChat = () => {
    const newId = 'chat_' + Date.now();

    // Create a TEMPORARY chat - don't add to history yet, don't save to localStorage
    setActiveChatId(newId);
    setMessages([]);
    setIsTemporaryChat(true);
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
      let chatTitleToSend = 'New Chat';

      if (isTemporaryChat) {
        // Generate title from first message
        const generatedTitle = chatbotService.generateTitleFromMessage(currentMsgText);
        
        // Create the chat entry in history and persist to localStorage
        const newThread = {
          _id: activeChatId,
          chatTitle: generatedTitle,
          lastUpdated: new Date().toISOString(),
          messageCount: 1
        };

        setHistory((prev) => [newThread, ...prev.filter((chat) => chat._id !== activeChatId)]);
        const savedChats = getSavedChats();
        saveChats([newThread, ...savedChats.filter((chat) => chat._id !== activeChatId)]);
        setIsTemporaryChat(false);
        chatTitleToSend = generatedTitle;
      } else {
        const currentChat = history.find(c => c._id === activeChatId);
        chatTitleToSend = currentChat ? currentChat.chatTitle : 'New Chat';
      }

      const data = await chatbotService.sendMessage(activeChatId, currentMsgText, chatTitleToSend);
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
      <div className="hidden md:flex w-72 border-r border-white/5 flex-col justify-between bg-cyber-sec/30">
        
        {/* Sidebar Header */}
        <div className="p-4 border-b border-white/5 space-y-3">
          <button
            onClick={() => {
              handleNewChat();
              setSearchQuery('');
            }}
            className="w-full py-2.5 rounded-xl border border-dashed border-cyber-purple/40 hover:border-cyber-purple hover:bg-cyber-purple/5 text-cyber-purple font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" /> New Chat
          </button>
          <div className="relative">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search threads..."
              className="w-full rounded-2xl border border-white/10 bg-cyber-bg/70 px-3 py-2 text-[11px] text-cyber-text placeholder:text-cyber-muted focus:border-cyber-purple focus:outline-none focus:ring-1 focus:ring-cyber-purple"
            />
            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-cyber-muted w-4 h-4" />
          </div>
        </div>

        {/* Sidebar List */}
        <div className="flex-1 overflow-y-auto p-2 flex flex-col gap-1.5 no-scrollbar">
          {loadingHistory ? (
            <div className="py-12 flex justify-center"><Spinner size="sm" /></div>
          ) : filteredHistory.length === 0 ? (
            <span className="text-[10px] text-cyber-muted text-center py-10">No matching chats found.</span>
          ) : (
            filteredHistory.map((chat) => (
              <div
                key={chat._id}
                onClick={() => selectChat(chat._id)}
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
                    <span className="text-[9px] text-cyber-muted mt-0.5 font-mono">{chat.lastMessage ? truncateText(chat.lastMessage, 24) : `${chat.messageCount || 0} messages`}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRenameThread(chat, e);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-cyber-bg/80 rounded text-cyber-muted transition-all"
                    title="Rename thread"
                  >
                    <FiEdit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDeleteThread(chat._id, e)}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-cyber-danger/10 hover:text-cyber-danger rounded text-cyber-muted transition-all cursor-pointer"
                    title="Delete audit log"
                  >
                    <FiTrash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Mobile Sidebar Overlay */}
      <div className={`fixed inset-y-0 left-0 z-40 w-72 border-r border-white/10 bg-cyber-sec/95 p-4 transition-transform duration-300 md:hidden ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm font-semibold text-cyber-text">Chat history</div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="rounded-xl border border-white/10 bg-cyber-bg/80 p-2 text-cyber-text hover:border-cyber-purple/40"
          >
            <FiArrowLeft className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <button
            onClick={() => {
              handleNewChat();
              setSearchQuery('');
              setSidebarOpen(false);
            }}
            className="w-full py-2.5 rounded-xl border border-dashed border-cyber-purple/40 hover:border-cyber-purple hover:bg-cyber-purple/5 text-cyber-purple font-bold text-xs tracking-wider uppercase transition-all flex items-center justify-center gap-2 cursor-pointer"
          >
            <FiPlus className="w-4 h-4" /> New Chat
          </button>
          <div className="relative">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search threads..."
              className="w-full rounded-2xl border border-white/10 bg-cyber-bg/70 px-3 py-2 text-[11px] text-cyber-text placeholder:text-cyber-muted focus:border-cyber-purple focus:outline-none focus:ring-1 focus:ring-cyber-purple"
            />
            <FiSearch className="absolute right-3 top-1/2 -translate-y-1/2 text-cyber-muted w-4 h-4" />
          </div>
        </div>
        <div className="mt-4 flex-1 overflow-y-auto p-1 flex flex-col gap-1.5 no-scrollbar">
          {loadingHistory ? (
            <div className="py-12 flex justify-center"><Spinner size="sm" /></div>
          ) : filteredHistory.length === 0 ? (
            <span className="text-[10px] text-cyber-muted text-center py-10">No matching chats found.</span>
          ) : (
            filteredHistory.map((chat) => (
              <div
                key={chat._id}
                onClick={() => {
                  selectChat(chat._id);
                  setSidebarOpen(false);
                }}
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
                    <span className="text-[9px] text-cyber-muted mt-0.5 font-mono">{chat.lastMessage ? truncateText(chat.lastMessage, 24) : `${chat.messageCount || 0} messages`}</span>
                  </div>
                </div>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRenameThread(chat, e);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-cyber-bg/80 rounded text-cyber-muted transition-all"
                  title="Rename thread"
                >
                  <FiEdit2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
      {sidebarOpen && <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* 2. Chat Area */}
      <div className="flex-1 flex flex-col justify-between bg-cyber-bg/40">
        
        {/* Active Chat Header */}
        <div className="h-16 border-b border-white/5 px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-cyber-bg/80 p-2 text-cyber-text hover:border-cyber-purple/40 md:hidden"
            >
              <FiMenu className="w-4 h-4" />
            </button>
            <div>
              <p className="text-[11px] uppercase tracking-[0.35em] text-cyber-muted mb-1">CyberTips AI</p>
              <h2 className="text-sm font-semibold text-cyber-text truncate max-w-[calc(100%-170px)]">
                {history.find((chat) => chat._id === activeChatId)?.chatTitle || 'New conversation'}
              </h2>
            </div>
          </div>
        </div>

        {/* Message Container */}
        <div className="flex-1 overflow-y-auto p-6 flex flex-col gap-5 no-scrollbar">
          {!activeChatId ? (
            <div className="h-full flex flex-col items-center justify-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center">
                <FiMessageSquare className="w-8 h-8 text-cyber-purple" />
              </div>
              <div className="text-center max-w-sm">
                <p className="text-sm font-semibold text-cyber-text mb-1">No conversation selected</p>
                <p className="text-[11px] text-cyber-muted">Click "New Chat" or choose a previous conversation to begin. Your chat history is saved automatically after the first message.</p>
              </div>
            </div>
          ) : loadingMessages ? (
            <div className="h-full flex items-center justify-center"><Spinner size="md" color="purple" /></div>
          ) : messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center gap-4 text-center px-4">
              <div className="w-16 h-16 rounded-3xl bg-cyber-purple/10 border border-cyber-purple/20 flex items-center justify-center">
                <FiStar className="w-8 h-8 text-cyber-purple" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-cyber-text">Welcome to CyberTips AI</h3>
                <p className="mt-2 text-[11px] text-cyber-muted max-w-xs">
                  Ask anything related to cybersecurity, compliance, or secure configuration. Your conversation is created only after your first message.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-cyber-sec/50 p-4 text-xs leading-relaxed text-cyber-text max-w-xl">
                {renderChatMessage(WELCOME_MESSAGE.content)}
              </div>
            </div>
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
                      <span className="text-[10px] text-cyber-muted font-mono self-end">
                        {formatTimestamp(msg.timestamp)}
                      </span>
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
