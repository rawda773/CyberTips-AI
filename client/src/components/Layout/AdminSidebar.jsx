import { NavLink } from 'react-router-dom';
import { FiSliders, FiUsers, FiActivity, FiFileText, FiTrendingUp, FiCpu, FiAlertOctagon, FiSettings, FiShield, FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const AdminSidebar = ({ collapsed, setCollapsed }) => {

  const menuItems = [
    { name: 'Dashboard', path: '/admin', icon: <FiSliders className="w-5 h-5" /> },
    { name: 'Users', path: '/admin/users', icon: <FiUsers className="w-5 h-5" /> },
    { name: 'Logs & Monitoring', path: '/admin/logs', icon: <FiActivity className="w-5 h-5" /> },
    { name: 'Reports', path: '/admin/reports', icon: <FiFileText className="w-5 h-5" /> },
    { name: 'Analytics', path: '/admin/analytics', icon: <FiTrendingUp className="w-5 h-5" /> },
    { name: 'AI Monitoring', path: '/admin/ai-monitoring', icon: <FiCpu className="w-5 h-5" /> },
    { name: 'Security Center', path: '/admin/security', icon: <FiAlertOctagon className="w-5 h-5" /> },
    { name: 'Settings', path: '/admin/settings', icon: <FiSettings className="w-5 h-5" /> },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 h-screen z-30 bg-cyber-sec border-r border-white/5 flex flex-col justify-between transition-all duration-300 ${
        collapsed ? 'w-20' : 'w-64'
      }`}
    >
      <div>
        {/* Sidebar Header */}
        <div className="h-16 flex items-center justify-between px-4 border-b border-white/5 bg-cyber-bg/50">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyber-purple to-cyber-blue flex items-center justify-center flex-shrink-0 shadow-lg shadow-cyber-purple/20">
              <FiShield className="w-4 h-4 text-white" />
            </div>
            {!collapsed && (
              <span className="font-bold tracking-wider text-xs bg-gradient-to-r from-white via-cyber-blue to-cyber-purple bg-clip-text text-transparent truncate">
                CyberTips.AI ADMIN
              </span>
            )}
          </div>
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="text-cyber-muted hover:text-cyber-text p-1 hover:bg-white/5 rounded-lg transition-colors cursor-pointer"
          >
            {collapsed ? <FiChevronRight className="w-5 h-5" /> : <FiChevronLeft className="w-5 h-5" />}
          </button>
        </div>

        {/* Menu Items */}
        <nav className="p-3 flex flex-col gap-1.5 max-h-[60vh] overflow-y-auto no-scrollbar">
          {menuItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/admin'}
              className={({ isActive }) =>
                `flex items-center gap-4 px-4 py-2.5 rounded-xl transition-all group relative ${
                  isActive
                    ? 'bg-cyber-purple/10 text-cyber-purple border border-cyber-purple/20 shadow-md shadow-cyber-purple/5'
                    : 'text-cyber-muted hover:text-cyber-text hover:bg-white/5 border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <div className={isActive ? 'text-cyber-purple' : 'text-cyber-muted group-hover:text-cyber-text transition-colors'}>
                    {item.icon}
                  </div>
                  {!collapsed && <span className="text-xs font-semibold tracking-wide uppercase">{item.name}</span>}
                  
                  {/* Indicator Dot */}
                  {isActive && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-cyber-purple shadow shadow-cyber-purple" />
                  )}

                  {/* Tooltip for collapsed mode */}
                  {collapsed && (
                    <div className="absolute left-full ml-4 px-3 py-1.5 rounded-md bg-cyber-sec border border-white/10 text-xs font-medium text-cyber-text opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap shadow-xl">
                      {item.name}
                    </div>
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Footer */}
      <div className="p-3 border-t border-white/5">
        <div className="text-center text-xs text-gray-500 py-3">
          CyberTips AI © 2026
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
