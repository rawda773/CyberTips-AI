import { useState, useEffect } from 'react';
import { FiSearch, FiEdit, FiTrash2, FiUserCheck, FiUserX, FiX, FiLock } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const AdminUsers = () => {
  const { addNotification } = useNotification();
  const [users, setUsers] = useState([]);
  const [searchVal, setSearchVal] = useState('');
  const [loading, setLoading] = useState(true);

  // Edit Modal State
  const [selectedUser, setSelectedUser] = useState(null);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('user');
  const [editStatus, setEditStatus] = useState('active');
  const [newPassword, setNewPassword] = useState('');
  const [updating, setUpdating] = useState(false);

  const fetchUsers = async (query = '') => {
    try {
      const data = await adminService.getUsers(query);
      if (data.success) {
        setUsers(data.users);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchUsers(searchVal);
  };

  const handleToggleSuspend = async (id, e) => {
    e.stopPropagation();
    try {
      const data = await adminService.toggleSuspend(id);
      if (data.success) {
        addNotification('Status Updated', data.message, 'success');
        setUsers(prev =>
          prev.map(u => (u._id === id ? { ...u, status: u.status === 'active' ? 'suspended' : 'active' } : u))
        );
      }
    } catch (err) {
      addNotification('Action Blocked', err.response?.data?.message || err.message, 'danger');
    }
  };

  const handleDelete = async (id, email) => {
    if (!window.confirm(`Permanently terminate user nodes ${email}? This action is irreversible.`)) return;

    try {
      const data = await adminService.deleteUser(id);
      if (data.success) {
        addNotification('User Terminated', data.message, 'success');
        setUsers(prev => prev.filter(u => u._id !== id));
      }
    } catch (err) {
      addNotification('Failed to Delete', err.response?.data?.message || err.message, 'danger');
    }
  };

  const handleOpenEdit = (user) => {
    setSelectedUser(user);
    setEditName(user.name);
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditStatus(user.status);
    setNewPassword('');
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const data = await adminService.updateUser(selectedUser._id, {
        name: editName,
        email: editEmail,
        role: editRole,
        status: editStatus
      });

      if (data.success) {
        addNotification('Node Updated', data.message, 'success');
        
        // Force password reset if provided
        if (newPassword.trim()) {
          const passData = await adminService.resetPassword(selectedUser._id, newPassword);
          addNotification('Credentials Reset', passData.message, 'success');
        }

        // Close modal and refresh list
        setSelectedUser(null);
        fetchUsers(searchVal);
      }
    } catch (err) {
      addNotification('Error', err.response?.data?.message || err.message, 'danger');
    } finally {
      setUpdating(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 text-left font-sans">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-wide m-0">Identity Node Manager</h1>
          <p className="text-sm text-cyber-muted mt-1">Audit permissions, adjust suspension flags, and purge system access.</p>
        </div>
      </div>

      {/* Search Input Filter */}
      <form onSubmit={handleSearchSubmit} className="glass-panel border-white/5 p-4 rounded-2xl flex gap-3 shadow">
        <div className="relative flex-1">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
          <input
            type="text"
            placeholder="Query users by name or email alias..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-cyber-bg/50 border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-2.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
        >
          Search Database
        </button>
      </form>

      {/* Users grid table */}
      {loading ? (
        <div className="py-20 flex justify-center"><Spinner size="lg" color="blue" /></div>
      ) : (
        <div className="glass-panel border-white/5 rounded-2xl overflow-hidden shadow-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-xs font-sans">
              <thead className="bg-cyber-sec/45 border-b border-white/5 text-cyber-muted uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-6 py-4 text-left font-semibold">User Details</th>
                  <th className="px-6 py-4 text-left font-semibold">Access Level</th>
                  <th className="px-6 py-4 text-left font-semibold">Node Status</th>
                  <th className="px-6 py-4 text-left font-semibold">Created Date</th>
                  <th className="px-6 py-4 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 bg-cyber-sec/15">
                {users.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="px-6 py-12 text-center text-cyber-muted">No nodes found.</td>
                  </tr>
                ) : (
                  users.map((u) => (
                    <tr key={u._id} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-semibold text-white">{u.name}</span>
                          <span className="text-cyber-muted font-mono text-[10px]">{u.email}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono border font-bold uppercase ${
                          u.role === 'admin' ? 'bg-cyber-purple/10 border-cyber-purple/20 text-cyber-purple' : 'bg-cyber-blue/10 border-cyber-blue/20 text-cyber-blue'
                        }`}>
                          {u.role}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-mono border font-bold uppercase ${
                          u.status === 'active' ? 'bg-cyber-success/10 border-cyber-success/20 text-cyber-success' : 'bg-cyber-danger/10 border-cyber-danger/20 text-cyber-danger'
                        }`}>
                          {u.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-cyber-muted font-mono">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2.5">
                          {/* Suspend/Unsuspend Button */}
                          <button
                            onClick={(e) => handleToggleSuspend(u._id, e)}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              u.status === 'active' 
                                ? 'border-cyber-danger/20 text-cyber-danger/80 hover:bg-cyber-danger/10' 
                                : 'border-cyber-success/20 text-cyber-success/80 hover:bg-cyber-success/10'
                            }`}
                            title={u.status === 'active' ? "Suspend Node" : "Active Node"}
                          >
                            {u.status === 'active' ? <FiUserX className="w-4 h-4" /> : <FiUserCheck className="w-4 h-4" />}
                          </button>

                          {/* Edit Details */}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 rounded-lg border border-cyber-blue/20 text-cyber-blue/80 hover:bg-cyber-blue/10 transition-colors cursor-pointer"
                            title="Edit Permissions"
                          >
                            <FiEdit className="w-4 h-4" />
                          </button>

                          {/* Delete */}
                          <button
                            onClick={() => handleDelete(u._id, u.email)}
                            className="p-1.5 rounded-lg border border-cyber-danger/20 text-cyber-danger/80 hover:bg-cyber-danger/10 transition-colors cursor-pointer"
                            title="Terminate Node"
                          >
                            <FiTrash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Edit Details Modal */}
      {selectedUser && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-6">
          <div className="w-full max-w-lg bg-cyber-sec border border-cyber-purple/20 rounded-2xl p-6 shadow-2xl relative">
            
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-5">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <FiEdit className="text-cyber-blue" /> Edit Node: {selectedUser.email}
              </h3>
              <button
                onClick={() => setSelectedUser(null)}
                className="text-cyber-muted hover:text-cyber-text p-1 hover:bg-white/5 rounded transition-all cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleUpdateSubmit} className="flex flex-col gap-4 text-xs font-sans">
              
              {/* Alias Name */}
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Identity Alias</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                />
              </div>

              {/* Email Alias */}
              <div className="flex flex-col gap-1.5">
                <label className="text-cyber-muted font-semibold uppercase tracking-wider">Secure Email</label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                />
              </div>

              {/* Role & Status Row */}
              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Access Role</label>
                  <select
                    value={editRole}
                    onChange={(e) => setEditRole(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  >
                    <option value="user">USER (Standard)</option>
                    <option value="admin">ADMIN (Privileged)</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Status Flag</label>
                  <select
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              {/* Force Password Reset */}
              <div className="flex flex-col gap-1.5 border-t border-white/5 pt-4 mt-2">
                <label className="text-cyber-purple font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <FiLock /> Force Password Override
                </label>
                <input
                  type="password"
                  placeholder="Enter new credentials key if override required..."
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all font-mono"
                />
              </div>

              {/* Actions submit */}
              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="px-5 py-2.5 rounded-xl border border-white/10 text-cyber-text font-bold hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="px-6 py-2.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {updating ? 'Saving changes...' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
