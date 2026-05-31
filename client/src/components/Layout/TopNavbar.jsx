import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { FiSearch, FiBell, FiUser, FiSettings, FiLogOut, FiCheck, FiMail, FiTrash2 } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import userService from '../../services/user';
import { useNotification } from '../../context/NotificationContext';

const TopNavbar = ({ searchPlaceholder = "Search systems, logs, and threats..." }) => {
  const { user, logout } = useAuth();
  const { addNotification } = useNotification();
  const navigate = useNavigate();
  
  const [searchVal, setSearchVal] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // Fetch notifications
  const fetchNotifications = async () => {
    try {
      const data = await userService.getNotifications();
      if (data.success) {
        setNotifications(data.notifications);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchNotifications();
    
    // Close menus on click outside
    const handleClickOutside = (event) => {
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAsRead = async (id, e) => {
    e.stopPropagation();
    try {
      const data = await userService.markAsRead(id);
      if (data.success) {
        setNotifications(prev =>
          prev.map(n => (n._id === id ? { ...n, read: true } : n))
        );
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleClearAll = async () => {
    try {
      const data = await userService.clearNotifications();
      if (data.success) {
        setNotifications([]);
        addNotification('Clean Audit', 'All notifications cleared from dashboard view.', 'success');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (!searchVal.trim()) return;
    
    if (user?.role === 'admin') {
      navigate(`/admin/users?search=${encodeURIComponent(searchVal)}`);
    } else {
      navigate(`/dashboard/news?search=${encodeURIComponent(searchVal)}`);
    }
  };

  const unreadCount = notifications.filter(n => !n.read).length;

  return (
    <header className="h-16 bg-cyber-sec border-b border-white/5 flex items-center justify-between px-6 sticky top-0 z-20 backdrop-blur-md bg-cyber-sec/90">
      
      {/* Search Bar - only in top navbar */}
      <form onSubmit={handleSearchSubmit} className="w-96 max-w-full">
        <div className="relative">
          <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder={searchPlaceholder}
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-cyber-bg/60 border border-white/10 text-cyber-text text-sm focus:outline-none focus:border-cyber-purple focus:ring-1 focus:ring-cyber-purple transition-all"
          />
        </div>
      </form>

      {/* Actions */}
      <div className="flex items-center gap-4">
        {/* Notifications Dropdown */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2 bg-cyber-bg/60 border border-white/10 text-cyber-muted hover:text-cyber-text rounded-xl transition-all relative hover:border-white/20 cursor-pointer"
          >
            <FiBell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 bg-cyber-danger text-white font-bold text-[9px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-cyber-sec animate-pulse shadow-md shadow-cyber-danger/30">
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifications && (
            <div className="absolute right-0 mt-3 w-80 rounded-xl bg-cyber-sec border border-white/10 shadow-2xl p-2 z-50 overflow-hidden">
              <div className="flex items-center justify-between p-3 border-b border-white/5">
                <h4 className="font-semibold text-sm text-white">System Security Feed</h4>
                {notifications.length > 0 && (
                  <button
                    onClick={handleClearAll}
                    className="text-xs text-cyber-danger hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    <FiTrash2 className="w-3 h-3" /> Clear all
                  </button>
                )}
              </div>
              <div className="max-h-72 overflow-y-auto no-scrollbar py-1">
                {notifications.length === 0 ? (
                  <div className="text-center py-6 text-xs text-cyber-muted">
                    No active notifications. Systems safe.
                  </div>
                ) : (
                  notifications.map((notif) => (
                    <div
                      key={notif._id}
                      className={`p-3 rounded-lg flex gap-3 transition-colors hover:bg-white/5 ${
                        !notif.read ? 'bg-cyber-purple/5' : ''
                      }`}
                    >
                      <div className="flex-1 overflow-hidden">
                        <div className="flex items-center justify-between gap-2">
                          <h5 className={`text-xs font-semibold truncate ${
                            notif.type === 'danger' ? 'text-cyber-danger' : 
                            notif.type === 'warning' ? 'text-cyber-warning' : 
                            notif.type === 'success' ? 'text-cyber-success' : 'text-cyber-blue'
                          }`}>
                            {notif.title}
                          </h5>
                          <span className="text-[9px] text-cyber-muted whitespace-nowrap">
                            {new Date(notif.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-[11px] text-cyber-muted mt-1 leading-normal line-clamp-2">
                          {notif.message}
                        </p>
                      </div>
                      {!notif.read && (
                        <button
                          onClick={(e) => handleMarkAsRead(notif._id, e)}
                          className="p-1 hover:bg-white/10 rounded text-cyber-purple hover:text-white transition-all cursor-pointer self-start"
                          title="Mark read"
                        >
                          <FiCheck className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Vertical divider */}
        <div className="w-[1px] h-6 bg-white/10" />

        {/* Profile Dropdown */}
        <div className="relative font-sans" ref={profileRef}>
          <button
            onClick={() => setShowProfileMenu(!showProfileMenu)}
            className="flex items-center gap-3 p-1.5 bg-cyber-bg/60 border border-white/10 hover:border-white/20 rounded-xl transition-all cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden border border-white/10 bg-cyber-bg flex items-center justify-center shadow shadow-cyber-purple/10">
              {user?.avatar ? (
                <img
                  src={user.avatar}
                  alt="User avatar"
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-white font-bold text-sm">{user?.name ? user.name[0] : 'U'}</span>
              )}
            </div>
            <span className="text-sm font-semibold text-cyber-muted hover:text-cyber-text hidden md:inline pr-2">
              {user?.name || 'Jane Smith'}
            </span>
          </button>

          {showProfileMenu && (
            <div className="absolute right-0 mt-3 w-56 rounded-xl bg-cyber-sec border border-white/10 shadow-2xl p-2 z-50 overflow-hidden">
              <div className="p-3 border-b border-white/5 overflow-hidden">
                <p className="text-xs text-cyber-muted">Logged in as</p>
                <p className="text-sm font-semibold text-cyber-text truncate">{user?.name}</p>
                <p className="text-xs text-cyber-muted truncate">{user?.email}</p>
              </div>
              <div className="py-1 flex flex-col gap-0.5">
                <Link
                  to={user?.role === 'admin' ? '/admin/settings?view=profile' : '/dashboard/settings?view=profile'}
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-cyber-muted hover:text-cyber-text hover:bg-white/5 transition-all"
                >
                  <FiUser className="w-4 h-4" /> Profile Details
                </Link>
                <Link
                  to={user?.role === 'admin' ? '/admin/settings' : '/dashboard/settings'}
                  onClick={() => setShowProfileMenu(false)}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-cyber-muted hover:text-cyber-text hover:bg-white/5 transition-all"
                >
                  <FiSettings className="w-4 h-4" /> Account Settings
                </Link>
                <hr className="border-white/5 my-1" />
                <button
                  onClick={() => {
                    setShowProfileMenu(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-cyber-danger hover:bg-cyber-danger/10 transition-all text-left cursor-pointer"
                >
                  <FiLogOut className="w-4 h-4" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default TopNavbar;
