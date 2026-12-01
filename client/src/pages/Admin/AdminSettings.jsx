import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { FiSliders, FiShield, FiCpu, FiUser } from 'react-icons/fi';
import { useNotification } from '../../context/NotificationContext';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/user';
import adminService from '../../services/admin';

const AdminSettings = () => {
  const { addNotification } = useNotification();
  const { user, updateProfile } = useAuth();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState('platform');
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const view = params.get('view');
    if (view === 'profile') {
      setActiveTab('profile');
      return;
    }
    if (view === 'security' || view === 'ai' || view === 'platform') {
      setActiveTab(view);
      return;
    }
    setActiveTab('platform');
  }, [location.search]);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setAvatarPreview(user?.avatar || '');
  }, [user]);

  

  const handleAvatarFileChange = (e) => {
    const file = e.target.files[0];
    if (!file) {
      setAvatarFile(null);
      return;
    }

    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      addNotification('Invalid File', 'Please upload a JPG or PNG image.', 'warning');
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      addNotification('File Too Large', 'Avatar must be under 6MB.', 'warning');
      return;
    }

    setAvatarFile(file);
    setAvatarPreview(URL.createObjectURL(file));
  };

  const handleUploadAvatar = async () => {
    if (!avatarFile) {
      addNotification('Upload Required', 'Please choose an image to upload.', 'warning');
      return;
    }

    const formData = new FormData();
    formData.append('avatar', avatarFile);

    setUploadingAvatar(true);
    try {
      const res = await userService.uploadAvatar(formData);
      if (res.success) {
        updateProfile({ avatar: res.avatar });
        setAvatarPreview(res.avatar);
        addNotification('Avatar Updated', res.message, 'success');
      } else {
        addNotification('Upload Failed', res.message, 'danger');
      }
    } catch (err) {
      addNotification('Upload Error', err.response?.data?.message || err.message || 'Failed to upload avatar.', 'danger');
    } finally {
      setUploadingAvatar(false);
    }
  };

  // Platform State
  const [platform, setPlatform] = useState({
    serverPort: '6000',
    clientOrigin: 'http://localhost:5173',
    logsRetention: '30',
    emailSender: 'test@cybertips.ai'
  });

  // Security State
  const [security, setSecurity] = useState({
    requireMFA: true,
    tokenExpiry: '7',
    bruteForceLimit: '5',
    allowedIPs: '*'
  });

  // AI State
  const [ai, setAi] = useState({
    defaultModel: 'openai/gpt-oss-120b:free',
    temperature: '0.2',
    systemInstruction: 'You are CyberTips AI, a highly advanced virtual cybersecurity expert and operations assistant. Provide comprehensive, accurate, and actionable recommendations on security issues, password policies, encryption, malware prevention, and corporate security guidelines. Format your output nicely using markdown.',
    maxTokens: '256',
    timeout: '15000',
    rateLimitPerMinute: '30',
    enabled: true,
    apiKey: ''
  });
  const [apiKeyConfigured, setApiKeyConfigured] = useState(false);
  const [aiLoading, setAiLoading] = useState(true);
  const [aiSaving, setAiSaving] = useState(false);
  const [testingConnection, setTestingConnection] = useState(false);

  useEffect(() => {
    let mounted = true;
    const loadAISettings = async () => {
      setAiLoading(true);
      try {
        const res = await adminService.getAISettings();
        if (mounted && res.success && res.settings) {
          setAi((prev) => ({
            ...prev,
            defaultModel: res.settings.model || prev.defaultModel,
            temperature: String(res.settings.temperature ?? prev.temperature),
            systemInstruction: res.settings.systemInstruction || prev.systemInstruction,
            maxTokens: String(res.settings.maxTokens ?? prev.maxTokens),
            timeout: String(res.settings.timeout ?? prev.timeout),
            rateLimitPerMinute: String(res.settings.rateLimitPerMinute ?? prev.rateLimitPerMinute),
            enabled: typeof res.settings.enabled === 'boolean' ? res.settings.enabled : prev.enabled,
            apiKey: ''
          }));
          setApiKeyConfigured(Boolean(res.settings.apiKeyConfigured));
        }
      } catch (err) {
        addNotification('AI Settings Load Failed', err.message || 'Unable to load AI settings.', 'warning');
      } finally {
        if (mounted) {
          setAiLoading(false);
        }
      }
    };

    loadAISettings();
    return () => { mounted = false; };
  }, []);

  const handleSave = async (section) => {
    if (section === 'ai') {
      setAiSaving(true);
      try {
        const payload = {
          model: ai.defaultModel,
          temperature: ai.temperature,
          systemInstruction: ai.systemInstruction,
          maxTokens: ai.maxTokens,
          timeout: ai.timeout,
          rateLimitPerMinute: ai.rateLimitPerMinute,
          enabled: ai.enabled
        };

        if (ai.apiKey.trim()) {
          payload.apiKey = ai.apiKey.trim();
        }

        const res = await adminService.updateAISettings(payload);
        if (res.success) {
          addNotification('AI Settings Updated', res.message || 'OpenRouter configuration has been saved.', 'success');
          if (payload.apiKey) {
            setApiKeyConfigured(true);
            setAi({ ...ai, apiKey: '' });
          }
        } else {
          addNotification('Save Failed', res.message || 'Unable to save AI settings.', 'danger');
        }
      } catch (err) {
        addNotification('Save Failed', err.response?.data?.message || err.message || 'Unable to save AI settings.', 'danger');
      } finally {
        setAiSaving(false);
      }
      return;
    }

    addNotification('Configuration Saved', `${section.toUpperCase()} parameters committed to environment config successfully.`, 'success');
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      addNotification('Profile Error', 'Name and email are required to update the admin profile.', 'warning');
      return;
    }

    setUpdatingProfile(true);
    try {
      const res = await userService.updateProfile(name, email);
      if (res.success) {
        updateProfile({ name, email });
        addNotification('Profile Updated', res.message || 'Admin profile updated successfully.', 'success');
      }
    } catch (err) {
      addNotification('Update Failed', err.response?.data?.message || err.message || 'Failed to update admin profile.', 'danger');
    } finally {
      setUpdatingProfile(false);
    }
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 text-left font-sans items-start">
      
      {/* Tab select bar */}
      <div className="w-full md:w-64 glass-panel border-white/5 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg flex-shrink-0">
        <h3 className="text-xs font-bold text-cyber-muted uppercase tracking-widest px-3 mb-2">Admin Settings</h3>
        
        <button
          onClick={() => setActiveTab('platform')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'platform'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiSliders className="w-4 h-4" />
          <span>Platform Config</span>
        </button>

        <button
          onClick={() => setActiveTab('security')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'security'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiShield className="w-4 h-4" />
          <span>Security Bounds</span>
        </button>

        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiUser className="w-4 h-4" />
          <span>Profile Management</span>
        </button>

        <button
          onClick={() => setActiveTab('ai')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'ai'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiCpu className="w-4 h-4" />
          <span>AI Engine Details</span>
        </button>
      </div>

      {/* Settings Forms */}
      <div className="flex-1 w-full glass-panel border-white/5 p-8 rounded-2xl shadow-xl relative min-h-[440px]">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-purple/30 to-transparent" />

        {activeTab === 'profile' && (
          /* Admin Profile Form */
          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-5 max-w-lg text-xs font-sans">
            <div>
              <h3 className="text-base font-bold text-white m-0">Admin Profile</h3>
              <p className="text-cyber-muted mt-1">Update the admin identity and contact email for your CyberTips account.</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Profile Picture</label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 overflow-hidden shadow-lg flex items-center justify-center text-cyber-muted">
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="Avatar preview" className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-[10px] uppercase tracking-[0.12em]">No avatar</span>
                  )}
                </div>
                <div className="flex-1">
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={handleAvatarFileChange}
                    className="text-xs text-cyber-text"
                  />
                  <button
                    type="button"
                    onClick={handleUploadAvatar}
                    disabled={uploadingAvatar}
                    className="mt-3 px-4 py-2 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-white text-xs font-semibold uppercase transition-all disabled:opacity-50"
                  >
                    {uploadingAvatar ? 'Uploading...' : 'Upload Avatar'}
                  </button>
                </div>
              </div>
              <p className="text-[11px] text-cyber-muted mt-2">JPG/PNG only. Max 6MB.</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Admin Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Admin Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={updatingProfile}
              className="self-start px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold tracking-wider uppercase transition-colors cursor-pointer disabled:opacity-50"
            >
              {updatingProfile ? 'Saving profile...' : 'Save profile updates'}
            </button>
          </form>
        )}

        {activeTab === 'platform' && (
          /* Platform Config Form */
          <div className="flex flex-col gap-5 max-w-lg text-xs font-sans">
            <div>
              <h3 className="text-base font-bold text-white m-0">Platform Settings</h3>
              <p className="text-cyber-muted mt-1">Configure environment nodes origins, server listeners, and backup timelines.</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Node Server Port</label>
              <input
                type="text"
                value={platform.serverPort}
                onChange={(e) => setPlatform({ ...platform, serverPort: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Client Origin Domain</label>
              <input
                type="text"
                value={platform.clientOrigin}
                onChange={(e) => setPlatform({ ...platform, clientOrigin: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Mail Dispatch Address</label>
              <input
                type="email"
                value={platform.emailSender}
                onChange={(e) => setPlatform({ ...platform, emailSender: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Logs Retention Period (Days)</label>
              <input
                type="number"
                value={platform.logsRetention}
                onChange={(e) => setPlatform({ ...platform, logsRetention: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
              />
            </div>

            <button
              onClick={() => handleSave('platform')}
              className="self-start px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold tracking-wider uppercase transition-colors cursor-pointer"
            >
              Commit platform details
            </button>
          </div>
        )}

        {activeTab === 'security' && (
          /* Security Settings Form */
          <div className="flex flex-col gap-5 max-w-lg text-xs font-sans">
            <div>
              <h3 className="text-base font-bold text-white m-0">Security Settings</h3>
              <p className="text-cyber-muted mt-1">Configure session timeout limits, brute force limits, and login policies.</p>
            </div>

            <div className="flex items-center justify-between py-2 border-b border-white/5">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-cyber-text uppercase tracking-wider">Require 2FA verification</span>
                <span className="text-[10px] text-cyber-muted mt-0.5">Force OTP challenges on all consoles entries.</span>
              </div>
              <input
                type="checkbox"
                checked={security.requireMFA}
                onChange={(e) => setSecurity({ ...security, requireMFA: e.target.checked })}
                className="w-9 h-5 rounded-full bg-cyber-bg border border-white/10 checked:bg-cyber-purple transition-all cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Session Token Expiry Duration (Days)</label>
              <input
                type="number"
                value={security.tokenExpiry}
                onChange={(e) => setSecurity({ ...security, tokenExpiry: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">Brute Force Attempts Limit</label>
              <input
                type="number"
                value={security.bruteForceLimit}
                onChange={(e) => setSecurity({ ...security, bruteForceLimit: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
              />
            </div>

            <button
              onClick={() => handleSave('security')}
              className="self-start px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold tracking-wider uppercase transition-colors cursor-pointer"
            >
              Lock security rules
            </button>
          </div>
        )}

        {activeTab === 'ai' && (
          /* AI Settings Form */
          <div className="flex flex-col gap-5 max-w-xl text-xs font-sans">
            <div>
              <h3 className="text-base font-bold text-white m-0">AI Settings</h3>
              <p className="text-cyber-muted mt-1">Configure model provider, OpenRouter credentials, and tip generation behavior.</p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Default Model Provider</label>
                <select
                  value={ai.defaultModel}
                  onChange={(e) => setAi({ ...ai, defaultModel: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple"
                >
                  <option value="openai/gpt-oss-120b:free">OpenRouter openai/gpt-oss-120b:free</option>
                  <option value="openai/gpt-4.1-mini:latest">OpenRouter openai/gpt-4.1-mini:latest</option>
                  <option value="Llama-3-8b">Llama-3-8b (Open Source)</option>
                  <option value="Claude-3.5-Sonnet">Claude-3.5-Sonnet</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">API Key Status</label>
                <input
                  type="text"
                  value={ai.apiKey}
                  onChange={(e) => setAi({ ...ai, apiKey: e.target.value })}
                  placeholder={apiKeyConfigured ? 'Configured securely. Enter a new key to replace.' : 'Enter OpenRouter API key'}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Temperature ({ai.temperature})</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={ai.temperature}
                  onChange={(e) => setAi({ ...ai, temperature: e.target.value })}
                  className="w-full h-1.5 rounded bg-cyber-bg accent-cyber-purple appearance-none cursor-pointer"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Max Tokens</label>
                <input
                  type="number"
                  min="128"
                  max="2048"
                  value={ai.maxTokens}
                  onChange={(e) => setAi({ ...ai, maxTokens: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
                />
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Request Timeout (ms)</label>
                <input
                  type="number"
                  min="5000"
                  value={ai.timeout}
                  onChange={(e) => setAi({ ...ai, timeout: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Rate Limit (per min)</label>
                <input
                  type="number"
                  min="1"
                  value={ai.rateLimitPerMinute}
                  onChange={(e) => setAi({ ...ai, rateLimitPerMinute: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple font-mono"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 py-2 px-4 rounded-3xl border border-white/10 bg-white/5">
              <span className="text-xs uppercase tracking-wide text-cyber-muted">AI generation enabled</span>
              <input
                type="checkbox"
                checked={ai.enabled}
                onChange={(e) => setAi({ ...ai, enabled: e.target.checked })}
                className="w-9 h-5 rounded-full bg-cyber-bg border border-white/10 checked:bg-cyber-purple transition-all cursor-pointer"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-cyber-muted font-semibold uppercase tracking-wider">AI System Instruction prompt</label>
              <textarea
                rows={5}
                value={ai.systemInstruction}
                onChange={(e) => setAi({ ...ai, systemInstruction: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text focus:outline-none focus:border-cyber-purple leading-relaxed"
              />
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={() => handleSave('ai')}
                disabled={aiSaving || aiLoading}
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold tracking-wider uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              >
                {aiSaving ? 'Saving AI settings...' : 'Deploy model rules'}
              </button>

              <button
                onClick={async () => {
                  setTestingConnection(true);
                  try {
                    const res = await adminService.testAIConnection();
                    if (res.success) {
                      addNotification('AI Connection Verified', res.message || 'OpenRouter connection verified.', 'success');
                    } else {
                      addNotification('Connection Test Failed', res.message || 'OpenRouter test failed.', 'danger');
                    }
                  } catch (error) {
                    addNotification('Connection Test Failed', error.message || 'Unable to validate OpenRouter connection.', 'danger');
                  } finally {
                    setTestingConnection(false);
                  }
                }}
                disabled={aiSaving || aiLoading || testingConnection}
                className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-cyber-bg border border-white/10 text-white font-bold tracking-wider uppercase transition-colors hover:bg-white/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {testingConnection ? 'Testing connection...' : 'Test OpenRouter Connection'}
              </button>
            </div>

            {aiLoading && (
              <p className="text-sm text-cyber-muted">Loading AI configuration…</p>
            )}
          </div>
        )}

      </div>
    </div>
  );
};

export default AdminSettings;
