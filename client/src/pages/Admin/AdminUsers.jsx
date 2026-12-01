import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { FiSearch, FiEdit, FiTrash2, FiUserCheck, FiUserX, FiUser, FiX, FiLock, FiEye, FiEyeOff } from 'react-icons/fi';
import adminService from '../../services/admin';
import Spinner from '../../components/Common/Spinner';
import { useNotification } from '../../context/NotificationContext';

const AdminUsers = () => {
  const { addNotification } = useNotification();
  const [users, setUsers] = useState([]);
  const [searchVal, setSearchVal] = useState('');
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const location = useLocation();

  // Edit Modal State
  const [selectedUser, setSelectedUser] = useState(null);
  const [modalMode, setModalMode] = useState('');
  const [editName, setEditName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState('user');
  const [editStatus, setEditStatus] = useState('active');
  const [newPassword, setNewPassword] = useState('');
  const [createName, setCreateName] = useState('');
  const [createUsername, setCreateUsername] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createConfirmPassword, setCreateConfirmPassword] = useState('');
  const [createRole, setCreateRole] = useState('user');
  const [createStatus, setCreateStatus] = useState('active');
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [submitting, setSubmitting] = useState(false);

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
    const t = setTimeout(() => {
      const params = new URLSearchParams(location.search);
      const query = params.get('search') || '';
      setSearchVal(query);
      fetchUsers(query);
    }, 0);
    return () => clearTimeout(t);
  }, [location.search]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const query = searchVal.trim();
    if (query) {
      navigate(`/admin/users?search=${encodeURIComponent(query)}`);
    } else {
      navigate('/admin/users');
    }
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

  const resetCreateForm = () => {
    setCreateName('');
    setCreateUsername('');
    setCreateEmail('');
    setCreatePassword('');
    setCreateConfirmPassword('');
    setCreateRole('user');
    setCreateStatus('active');
    setShowCreatePassword(false);
    setShowConfirmPassword(false);
  };

  const handleOpenCreate = () => {
    setModalMode('create');
    setSelectedUser(null);
    resetCreateForm();
  };

  const handleOpenView = (user) => {
    setSelectedUser(user);
    setModalMode('view');
  };

  const handleOpenEdit = (user) => {
    setSelectedUser(user);
    setEditName(user.name);
    setEditUsername(user.username || '');
    setEditEmail(user.email);
    setEditRole(user.role);
    setEditStatus(user.status);
    setNewPassword('');
    setModalMode('edit');
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!createName.trim() || !createEmail.trim() || !createPassword.trim() || !createConfirmPassword.trim()) {
      addNotification('Validation Error', 'Name, email, password, and password confirmation are required.', 'danger');
      return;
    }

    if (createPassword.length < 8) {
      addNotification('Validation Error', 'Password must be at least 8 characters.', 'danger');
      return;
    }

    if (createPassword !== createConfirmPassword) {
      addNotification('Validation Error', 'Passwords do not match.', 'danger');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        name: createName.trim(),
        username: createUsername.trim(),
        email: createEmail.trim().toLowerCase(),
        password: createPassword,
        role: createRole,
        status: createStatus
      };

      const data = await adminService.createUser(payload);
      if (!data.success) {
        addNotification('Creation failed', data.message || 'Unable to create user.', 'danger');
      } else {
        addNotification('User Created', data.message, 'success');
        setUsers(prev => [data.user, ...prev]);
        setModalMode('');
        resetCreateForm();
      }
    } catch (err) {
      addNotification('Creation Error', err.response?.data?.message || err.message, 'danger');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      const data = await adminService.updateUser(selectedUser._id, {
        name: editName,
        username: editUsername,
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
      <form onSubmit={handleSearchSubmit} className="glass-panel border-white/5 p-4 rounded-2xl flex flex-col sm:flex-row items-center gap-3 shadow">
        <div className="relative flex-1 min-w-0">
          <FiSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyber-muted w-4.5 h-4.5" />
          <input
            type="text"
            placeholder="Query users by name, username, or email alias..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-xl bg-cyber-bg/50 border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
          />
        </div>
        <div className="flex gap-3 flex-shrink-0">
          <button
            type="button"
            onClick={handleOpenCreate}
            className="px-6 py-2.5 rounded-xl bg-cyber-blue hover:bg-cyber-blue/80 text-white font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
          >
            Create User
          </button>
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold text-xs tracking-wider uppercase transition-colors cursor-pointer"
          >
            Search Database
          </button>
        </div>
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
                          {u.username && (
                            <span className="text-cyber-blue font-mono text-[10px]">@{u.username}</span>
                          )}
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
                          <button
                            onClick={() => handleOpenView(u)}
                            className="p-1.5 rounded-lg border border-cyber-muted/20 text-cyber-muted hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                            title="View User"
                          >
                            <FiUser className="w-4 h-4" />
                          </button>

                          {/* Suspend/Unsuspend Button */}
                          <button
                            onClick={(e) => handleToggleSuspend(u._id, e)}
                            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                              u.status === 'active' 
                                ? 'border-cyber-danger/20 text-cyber-danger/80 hover:bg-cyber-danger/10' 
                                : 'border-cyber-success/20 text-cyber-success/80 hover:bg-cyber-success/10'
                            }`}
                            title={u.status === 'active' ? "Suspend Node" : "Activate Node"}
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
      {modalMode && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[999] flex items-center justify-center p-6">
          <div className="w-full max-w-lg bg-cyber-sec border border-cyber-purple/20 rounded-2xl p-6 shadow-2xl relative">
            
            <div className="flex items-center justify-between border-b border-white/5 pb-3 mb-5">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                {modalMode === 'create' ? (
                  <>
                    <FiUser className="text-cyber-blue" /> Create User
                  </>
                ) : modalMode === 'edit' ? (
                  <>
                    <FiEdit className="text-cyber-blue" /> Edit User: {selectedUser?.email}
                  </>
                ) : (
                  <>
                    <FiUser className="text-cyber-blue" /> View User: {selectedUser?.email}
                  </>
                )}
              </h3>
              <button
                onClick={() => setModalMode('')}
                className="text-cyber-muted hover:text-cyber-text p-1 hover:bg-white/5 rounded transition-all cursor-pointer"
              >
                <FiX className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={modalMode === 'create' ? handleCreateSubmit : handleUpdateSubmit}
              className="flex flex-col gap-4 text-xs font-sans"
            >
              <div className="grid grid-cols-1 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Full Name</label>
                  <input
                    type="text"
                    required
                    disabled={modalMode === 'view'}
                    value={modalMode === 'create' ? createName : editName}
                    onChange={(e) => modalMode === 'create' ? setCreateName(e.target.value) : setEditName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Username</label>
                  <input
                    type="text"
                    disabled={modalMode === 'view'}
                    value={modalMode === 'create' ? createUsername : modalMode === 'edit' ? editUsername : selectedUser?.username || ''}
                    onChange={(e) => {
                      if (modalMode === 'create') setCreateUsername(e.target.value);
                      else if (modalMode === 'edit') setEditUsername(e.target.value);
                    }}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Email</label>
                  <input
                    type="email"
                    required
                    disabled={modalMode === 'view'}
                    value={modalMode === 'create' ? createEmail : editEmail}
                    onChange={(e) => modalMode === 'create' ? setCreateEmail(e.target.value) : setEditEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  />
                </div>

                {modalMode === 'create' && (
                  <>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-cyber-muted font-semibold uppercase tracking-wider">Password</label>
                      <div className="relative">
                        <input
                          type={showCreatePassword ? 'text' : 'password'}
                          required
                          value={createPassword}
                          onChange={(e) => setCreatePassword(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCreatePassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cyber-muted hover:text-cyber-text transition-colors"
                        >
                          {showCreatePassword ? <FiEyeOff className="w-4.5 h-4.5" /> : <FiEye className="w-4.5 h-4.5" />}
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-cyber-muted font-semibold uppercase tracking-wider">Confirm Password</label>
                      <div className="relative">
                        <input
                          type={showConfirmPassword ? 'text' : 'password'}
                          required
                          value={createConfirmPassword}
                          onChange={(e) => setCreateConfirmPassword(e.target.value)}
                          className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword((prev) => !prev)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cyber-muted hover:text-cyber-text transition-colors"
                        >
                          {showConfirmPassword ? <FiEyeOff className="w-4.5 h-4.5" /> : <FiEye className="w-4.5 h-4.5" />}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Access Level</label>
                  <select
                    disabled={modalMode === 'view'}
                    value={modalMode === 'create' ? createRole : editRole}
                    onChange={(e) => modalMode === 'create' ? setCreateRole(e.target.value) : setEditRole(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                    <option value="analyst">Analyst</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-cyber-muted font-semibold uppercase tracking-wider">Node Status</label>
                  <select
                    disabled={modalMode === 'view'}
                    value={modalMode === 'create' ? createStatus : editStatus}
                    onChange={(e) => modalMode === 'create' ? setCreateStatus(e.target.value) : setEditStatus(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all"
                  >
                    <option value="active">Active</option>
                    <option value="suspended">Suspended</option>
                  </select>
                </div>
              </div>

              {modalMode === 'edit' && (
                <div className="flex flex-col gap-1.5 border-t border-white/5 pt-4 mt-2">
                  <label className="text-cyber-purple font-semibold uppercase tracking-wider flex items-center gap-1.5">
                    <FiLock /> Force Password Override
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      placeholder="Enter new password to override"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-cyber-bg border border-white/10 text-cyber-text text-xs focus:outline-none focus:border-cyber-purple transition-all font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((prev) => !prev)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-cyber-muted hover:text-cyber-text transition-colors"
                    >
                      {showNewPassword ? <FiEyeOff className="w-4.5 h-4.5" /> : <FiEye className="w-4.5 h-4.5" />}
                    </button>
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setModalMode('')}
                  className="px-5 py-2.5 rounded-xl border border-white/10 text-cyber-text font-bold hover:bg-white/5 transition-colors cursor-pointer"
                >
                  Close
                </button>
                {(modalMode === 'edit' || modalMode === 'create') && (
                  <button
                    type="submit"
                    disabled={modalMode === 'edit' ? updating : submitting}
                    className="px-6 py-2.5 rounded-xl bg-cyber-purple hover:bg-cyber-purple/80 text-white font-bold transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {modalMode === 'create'
                      ? submitting ? 'Creating...' : 'Create User'
                      : updating ? 'Saving...' : 'Save Changes'}
                  </button>
                )}
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminUsers;
