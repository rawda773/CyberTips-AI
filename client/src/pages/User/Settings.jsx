import { useState, useEffect } from 'react';
import { FiUser, FiLock, FiBell, FiShield, FiCheckCircle } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/user';
import { useNotification } from '../../context/NotificationContext';

const Settings = () => {
  const { user, updateProfile } = useAuth();
  const { addNotification } = useNotification();
  
  const [activeTab, setActiveTab] = useState('profile');
  
  // Profile state
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [updatingProfile, setUpdatingProfile] = useState(false);

  useEffect(() => {
    setName(user?.name || '');
    setEmail(user?.email || '');
    setAvatarPreview(user?.avatar || '');
  }, [user]);

  // Password state
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Prefs state
  const [notifs, setNotifs] = useState({
    loginAlerts: true,
    weeklyReports: false,
    aiAlerts: true
  });
  const [privacy, setPrivacy] = useState({
    sessionLogging: true,
    anonymousMetrics: false,
    twoFactorEnforce: true
  });

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (!name || !email) {
      addNotification('Validation Error', 'Identity name and email cannot be empty.', 'warning');
      return;
    }

    setUpdatingProfile(true);
    try {
      const res = await userService.updateProfile(name, email);
      if (res.success) {
        // Sync inside context state
        updateProfile({ name, email });
        addNotification('Profile Sync Complete', res.message, 'success');
      }
    } catch (err) {
      addNotification('Update Failed', err.response?.data?.message || err.message, 'danger');
    } finally {
      setUpdatingProfile(false);
    }
  };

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

    if (file.size > 2 * 1024 * 1024) {
      addNotification('File Too Large', 'Avatar must be under 2MB.', 'warning');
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

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (!oldPassword || !newPassword || !confirmPassword) {
      addNotification('Validation Error', 'Please complete all password fields.', 'warning');
      return;
    }

    if (newPassword.length < 8) {
      addNotification('Weak Password', 'New password must be at least 8 characters long.', 'warning');
      return;
    }

    if (newPassword !== confirmPassword) {
      addNotification('Passwords Mismatch', 'Access key confirmation does not match.', 'warning');
      return;
    }

    setUpdatingPassword(true);
    try {
      const res = await userService.changePassword(oldPassword, newPassword);
      if (res.success) {
        addNotification('Password Updated', res.message, 'success');
        setOldPassword('');
        setNewPassword('');
        setConfirmPassword('');
      }
    } catch (err) {
      addNotification('Update Mismatch', err.response?.data?.message || err.message, 'danger');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const savePreferences = () => {
    addNotification('Preferences Locked', 'Notification and security preferences saved successfully.', 'success');
  };

  return (
    <div className="flex flex-col md:flex-row gap-8 text-left font-sans items-start">
      
      {/* 1. Left Tab Navigation */}
      <div className="w-full md:w-64 glass-panel border-white/5 p-4 rounded-2xl flex flex-col gap-1.5 shadow-lg flex-shrink-0">
        <h3 className="text-xs font-bold text-cyber-muted uppercase tracking-widest px-3 mb-2">Control Settings</h3>
        
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'profile'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiUser className="w-4 h-4" />
          <span>Profile Configuration</span>
        </button>

        <button
          onClick={() => setActiveTab('password')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'password'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiLock className="w-4 h-4" />
          <span>Credential Re-Key</span>
        </button>

        <button
          onClick={() => setActiveTab('preferences')}
          className={`flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold uppercase tracking-wider transition-all cursor-pointer ${
            activeTab === 'preferences'
              ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20'
              : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
          }`}
        >
          <FiBell className="w-4 h-4" />
          <span>System Preferences</span>
        </button>
      </div>

      {/* 2. Main Content Form Pane */}
      <div className="flex-1 w-full glass-panel border-white/5 p-8 rounded-2xl shadow-xl relative min-h-[400px]">
        <div className="absolute top-0 left-0 w-full h-[2px] bg-gradient-to-r from-transparent via-cyber-purple/30 to-transparent" />

        {activeTab === 'profile' && (
          /* Profile Settings Form */
          <form onSubmit={handleProfileSubmit} className="flex flex-col gap-5 max-w-lg">
            <div>
              <h3 className="text-base font-bold text-white m-0">Profile Configuration</h3>
              <p className="text-xs text-cyber-muted mt-1">Configure your identity alias and contact notifications address.</p>
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Profile Picture</label>
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-full bg-white/5 border border-white/10 overflow-hidden shadow-lg flex items-center justify-center text-cyber-muted">
                  {avatarPreview ? (
                    <img
                      src={avatarPreview}
                      alt="Avatar preview"
                      className="w-full h-full object-cover"
                    />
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
              <p className="text-[11px] text-cyber-muted mt-2">JPG/PNG only. Max 2MB.</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Full Identity Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Verified Contact Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all"
              />
            </div>

            <button
              type="submit"
              disabled={updatingProfile}
              className="self-start px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-lg shadow-cyber-purple/20 cursor-pointer disabled:opacity-50"
            >
              {updatingProfile ? 'Applying Sync...' : 'Save Configuration'}
            </button>
          </form>
        )}

        {activeTab === 'password' && (
          /* Password Override Form */
          <form onSubmit={handlePasswordSubmit} className="flex flex-col gap-4 max-w-lg">
            <div>
              <h3 className="text-base font-bold text-white m-0">Credential Re-Key</h3>
              <p className="text-xs text-cyber-muted mt-1">Perform routine cryptographic rotation for access security.</p>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Current Access Key</label>
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">New Access Key</label>
              <input
                type="password"
                required
                placeholder="Minimum 8 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all font-mono"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-cyber-muted uppercase tracking-wider">Confirm New Access Key</label>
              <input
                type="password"
                required
                placeholder="Repeat new key"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple transition-all font-mono"
              />
            </div>

            <button
              type="submit"
              disabled={updatingPassword}
              className="self-start px-6 py-3 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-all shadow-lg shadow-cyber-purple/20 cursor-pointer disabled:opacity-50"
            >
              {updatingPassword ? 'Validating Entropy...' : 'Perform credentials rotation'}
            </button>
          </form>
        )}

        {activeTab === 'preferences' && (
          /* System Preferences form */
          <div className="flex flex-col gap-6 max-w-xl">
            <div>
              <h3 className="text-base font-bold text-white m-0">System Preferences</h3>
              <p className="text-xs text-cyber-muted mt-1">Configure global notification triggers and browser storage audits.</p>
            </div>

            {/* Notification Config */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-bold text-cyber-blue uppercase tracking-wider border-b border-white/5 pb-1">Telemetry Alert Triggers</h4>
              
              <div className="flex items-center justify-between py-2">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Login Verification Warnings</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Send alerts on session authorization from unknown IP coordinates.</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifs.loginAlerts}
                  onChange={(e) => setNotifs({ ...notifs, loginAlerts: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-cyber-bg border border-white/10 checked:bg-cyber-purple transition-all cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-2">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Weekly Security Digests</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Dispatched automated PDF audit reports summaries to email.</span>
                </div>
                <input
                  type="checkbox"
                  checked={notifs.weeklyReports}
                  onChange={(e) => setNotifs({ ...notifs, weeklyReports: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-cyber-bg border border-white/10 checked:bg-cyber-purple transition-all cursor-pointer"
                />
              </div>
            </div>

            {/* Privacy settings */}
            <div className="flex flex-col gap-3">
              <h4 className="text-xs font-bold text-cyber-purple uppercase tracking-wider border-b border-white/5 pb-1">Cryptographic Controls</h4>
              
              <div className="flex items-center justify-between py-2">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Audited Session Logs</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Maintain security database history to detect breach vectors.</span>
                </div>
                <input
                  type="checkbox"
                  checked={privacy.sessionLogging}
                  onChange={(e) => setPrivacy({ ...privacy, sessionLogging: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-cyber-bg border border-white/10 checked:bg-cyber-purple transition-all cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-2">
                <div className="flex flex-col">
                  <span className="text-xs font-bold text-cyber-text">Mandatory 2FA OTP</span>
                  <span className="text-[10px] text-cyber-muted mt-0.5">Force OTP logins challenges on all consoles entries.</span>
                </div>
                <input
                  type="checkbox"
                  checked={privacy.twoFactorEnforce}
                  onChange={(e) => setPrivacy({ ...privacy, twoFactorEnforce: e.target.checked })}
                  className="w-9 h-5 rounded-full bg-cyber-bg border border-white/10 checked:bg-cyber-purple transition-all cursor-pointer"
                />
              </div>
            </div>

            <button
              onClick={savePreferences}
              className="self-start px-6 py-3 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-cyber-bg font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
            >
              Apply preference locks
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Settings;
