import React, { useState, useEffect } from 'react';
import { LogOut, Database, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth, STUDIO_AVATARS } from '../context/AuthContext';
import { Avatar } from '../components/Avatar';

export function SettingsPage() {
  const { user, activeWorkspace, storageMode, logout, refreshSession } = useAuth();

  const [name, setName] = useState(user?.name || '');
  const [role, setRole] = useState(user?.role || 'Developer');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [profileMsg, setProfileMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [wsName, setWsName] = useState(activeWorkspace?.name || '');
  const [wsDescription, setWsDescription] = useState(activeWorkspace?.description || '');
  const [wsMsg, setWsMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingWs, setSavingWs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setRole(user.role);
      setAvatar(user.avatar);
    }
  }, [user]);

  useEffect(() => {
    if (activeWorkspace) {
      setWsName(activeWorkspace.name);
      setWsDescription(activeWorkspace.description || '');
    }
  }, [activeWorkspace]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      await apiRequest('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify({ name: name.trim(), role, avatar }),
      });
      await refreshSession();
      setProfileMsg({ type: 'ok', text: 'Profile updated successfully.' });
    } catch (err) {
      setProfileMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save profile.',
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    setWsMsg(null);
    setSavingWs(true);
    try {
      await apiRequest('/api/workspaces/current', {
        method: 'PUT',
        body: JSON.stringify({ name: wsName.trim(), description: wsDescription.trim() }),
      });
      await refreshSession();
      setWsMsg({ type: 'ok', text: 'Workspace settings saved.' });
    } catch (err) {
      setWsMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to save workspace settings.',
      });
    } finally {
      setSavingWs(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPassword.length < 6) {
      setPwMsg({ type: 'err', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwMsg({ type: 'err', text: 'New passwords do not match.' });
      return;
    }

    setSavingPw(true);
    try {
      await apiRequest('/api/auth/password', {
        method: 'PUT',
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPwMsg({ type: 'ok', text: 'Password updated successfully.' });
    } catch (err) {
      setPwMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-[#20212B]">Settings</h1>
        <p className="text-sm text-[#777D8C] mt-1">
          Manage your user profile, workspace configuration, and account security.
        </p>
      </div>

      {/* User Profile Settings */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#E8EAF0] rounded-xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between border-b border-[#E8EAF0] pb-4">
          <div>
            <h2 className="text-base font-semibold text-[#20212B]">User Profile</h2>
            <p className="text-xs text-[#777D8C] mt-0.5">{user?.email}</p>
          </div>
          {user && <Avatar src={avatar || user.avatar} name={name || user.name} size="lg" />}
        </div>

        {profileMsg && (
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
              profileMsg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {profileMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">Full Name</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
            >
              <option value="Admin">Admin</option>
              <option value="Project Manager">Project Manager</option>
              <option value="Developer">Developer</option>
              <option value="Designer">Designer</option>
              <option value="QA Engineer">QA Engineer</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#20212B] mb-2">
            Profile Avatar
          </label>
          <div className="flex items-center gap-3">
            {STUDIO_AVATARS.map((item) => (
              <button
                key={item.url}
                type="button"
                onClick={() => setAvatar(item.url)}
                className={`rounded-full p-0.5 border-2 transition-colors ${
                  avatar === item.url ? 'border-[#635BDB]' : 'border-transparent'
                }`}
              >
                <img
                  src={item.url}
                  alt={item.label}
                  referrerPolicy="no-referrer"
                  className="w-10 h-10 rounded-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save Profile'}
          </button>
        </div>
      </form>

      {/* Workspace & Database Settings */}
      <form
        onSubmit={handleSaveWorkspace}
        className="bg-white border border-[#E8EAF0] rounded-xl p-6 space-y-5"
      >
        <div className="border-b border-[#E8EAF0] pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[#20212B]">Workspace Settings</h2>
            <p className="text-xs text-[#777D8C] mt-0.5">
              Customize your active workspace name and description.
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777D8C]">
            <Database className="w-3.5 h-3.5 text-[#635BDB]" />
            <span>
              {storageMode === 'mongodb'
                ? 'MongoDB Atlas Connected'
                : 'Local Server Persistence (Configure MONGODB_URI for Atlas)'}
            </span>
          </div>
        </div>

        {wsMsg && (
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
              wsMsg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {wsMsg.text}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Workspace Name
            </label>
            <input
              type="text"
              value={wsName}
              onChange={(e) => setWsName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={wsDescription}
              onChange={(e) => setWsDescription(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingWs}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg disabled:opacity-60"
          >
            {savingWs ? 'Saving...' : 'Save Workspace'}
          </button>
        </div>
      </form>

      {/* Password Update */}
      <form
        onSubmit={handleUpdatePassword}
        className="bg-white border border-[#E8EAF0] rounded-xl p-6 space-y-4"
      >
        <div className="border-b border-[#E8EAF0] pb-4 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#635BDB]" />
          <h2 className="text-base font-semibold text-[#20212B]">Update Password</h2>
        </div>

        {pwMsg && (
          <div
            className={`px-3.5 py-2.5 rounded-lg text-xs font-medium border ${
              pwMsg.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-rose-50 border-rose-200 text-rose-700'
            }`}
          >
            {pwMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Current Password
            </label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              New Password
            </label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#20212B] mb-1.5">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-white border border-[#E8EAF0] rounded-lg focus:border-[#635BDB] focus:outline-none"
              required
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => void logout()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-rose-600 border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>

          <button
            type="submit"
            disabled={savingPw}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg disabled:opacity-60"
          >
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </div>
      </form>
    </div>
  );
}
