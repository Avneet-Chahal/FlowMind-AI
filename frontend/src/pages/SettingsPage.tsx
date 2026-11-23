import { useState, useMemo, useEffect, useCallback, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  User as UserIcon,
  Shield,
  KeyRound,
  Laptop,
  Sliders,
  Users,
  Copy,
  Check,
  Search,
  Trash2,
  UserPlus,
  X,
  Eye,
  EyeOff,
  LogOut,
  Sparkles,
  ShieldAlert,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import toast from 'react-hot-toast';
import Button from '@/components/common/Button';
import Input from '@/components/common/Input';
import { useAuthStore } from '@/store/authStore';
import {
  fetchUsers,
  updateUserRole,
  deleteUser,
  getAdminErrorMessage,
} from '@/services/adminService';
import type { User } from '@/types';

type SettingsTab = 'profile' | 'security' | 'sessions' | 'preferences' | 'admin';

interface SessionItem {
  id: string;
  device: string;
  browser: string;
  ip: string;
  location: string;
  lastActive: string;
  isCurrent: boolean;
}

const INITIAL_SESSIONS: SessionItem[] = [
  {
    id: 'sess_1',
    device: 'Windows PC (Workstation)',
    browser: 'Chrome 131.0',
    ip: '192.168.1.45 (Local Gateway)',
    location: 'San Francisco, CA, US',
    lastActive: 'Active now',
    isCurrent: true,
  },
  {
    id: 'sess_2',
    device: 'MacBook Pro 16"',
    browser: 'Safari 18.1',
    ip: '74.125.210.12',
    location: 'New York, NY, US',
    lastActive: '3 hours ago',
    isCurrent: false,
  },
  {
    id: 'sess_3',
    device: 'iPhone 16 Pro',
    browser: 'FlowMind Mobile Web',
    ip: '172.56.21.89',
    location: 'San Jose, CA, US',
    lastActive: 'Yesterday at 18:42',
    isCurrent: false,
  },
];

export default function SettingsPage() {
  const { user } = useAuthStore();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active Tab from query param or default
  const activeTab = (searchParams.get('tab') as SettingsTab) || 'profile';

  function setTab(tab: SettingsTab) {
    setSearchParams({ tab });
  }

  const isAdmin = user?.role?.toLowerCase() === 'admin';

  // --- Profile State ---
  const [profileName, setProfileName] = useState(user?.name || 'Administrator');
  const [profileEmail, setProfileEmail] = useState(user?.email || 'admin@flowmind.ai');
  const [copiedId, setCopiedId] = useState(false);

  function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    toast.success('Profile details updated successfully.');
  }

  function handleCopyId() {
    navigator.clipboard.writeText(user?.id || 'usr_flowmind_current');
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }

  // --- Security / Password State ---
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);

  function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (!currentPassword) {
      toast.error('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      toast.error('New password must be at least 8 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error('New passwords do not match.');
      return;
    }
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    toast.success('Password changed successfully.');
  }

  // --- Session State ---
  const [sessions, setSessions] = useState<SessionItem[]>(INITIAL_SESSIONS);

  function handleRevokeSession(id: string) {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    toast.success('Session revoked.');
  }

  function handleRevokeAllOther() {
    setSessions((prev) => prev.filter((s) => s.isCurrent));
    toast.success('All other sessions terminated.');
  }

  // --- Preferences State ---
  const [prefs, setPrefs] = useState({
    emailDigest: true,
    errorAlerts: true,
    autoRetry: true,
    defaultTimeout: '60',
    themeMode: 'dark-graphite-emerald',
  });

  // --- Admin User Management State ---
  const [usersList, setUsersList] = useState<User[]>([]);
  const [isLoadingUsers, setIsLoadingUsers] = useState(false);
  const [userError, setUserError] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'member' | 'viewer'>('all');
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);
  const [deletingUser, setDeletingUser] = useState<{ id: string; name: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [inviteForm, setInviteForm] = useState({
    name: '',
    email: '',
    role: 'member' as 'admin' | 'member' | 'viewer',
  });

  const loadUsers = useCallback(async () => {
    if (!isAdmin) return;
    setIsLoadingUsers(true);
    setUserError(null);
    try {
      const data = await fetchUsers();
      setUsersList(data);
    } catch (err) {
      const message = getAdminErrorMessage(err, 'Failed to load workspace users.');
      setUserError(message);
      toast.error(message);
    } finally {
      setIsLoadingUsers(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    if (activeTab === 'admin' && isAdmin) {
      void loadUsers();
    }
  }, [activeTab, isAdmin, loadUsers]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return usersList.filter((u) => {
      const matchQ = !q || u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      return matchQ && matchRole;
    });
  }, [usersList, userSearch, roleFilter]);

  async function handleUpdateUserRole(userId: string, newRole: 'admin' | 'member' | 'viewer') {
    setUpdatingUserId(userId);
    try {
      const updated = await updateUserRole(userId, newRole);
      setUsersList((prev) => prev.map((u) => (u.id === userId ? updated : u)));
      toast.success(`User role updated to ${newRole}.`);
    } catch (err) {
      const message = getAdminErrorMessage(err, 'Failed to update user role.');
      toast.error(message);
    } finally {
      setUpdatingUserId(null);
    }
  }

  async function handleConfirmDeleteUser() {
    if (!deletingUser) return;
    if (deletingUser.id === user?.id) {
      toast.error('You cannot delete your own account.');
      setDeletingUser(null);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteUser(deletingUser.id);
      setUsersList((prev) => prev.filter((u) => u.id !== deletingUser.id));
      toast.success(`User "${deletingUser.name}" removed successfully.`);
      setDeletingUser(null);
    } catch (err) {
      const message = getAdminErrorMessage(err, 'Failed to delete user.');
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  }

  function handleInviteUser(e: FormEvent) {
    e.preventDefault();
    if (!inviteForm.name.trim() || !inviteForm.email.trim()) {
      toast.error('Please enter name and email.');
      return;
    }
    const newUser: User = {
      id: `usr_${Date.now().toString(36)}`,
      name: inviteForm.name.trim(),
      email: inviteForm.email.trim(),
      role: inviteForm.role,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setUsersList((prev) => [newUser, ...prev]);
    setShowInviteModal(false);
    setInviteForm({ name: '', email: '', role: 'member' });
    toast.success(`Invited ${newUser.name} to workspace.`);
  }

  const initials = profileName
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2) || 'AD';

  return (
    <div className="mx-auto max-w-[1400px] space-y-6 p-5 sm:p-6 lg:p-8">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-brand-emerald/15 text-brand-mint">
              <Sliders size={14} />
            </span>
            <p className="text-sm font-medium text-brand-emerald">Account & Workspace</p>
          </div>
          <h1 className="mt-1 text-2xl font-bold text-fm-text-primary sm:text-3xl tracking-tight">
            Settings & Governance
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-fm-text-muted">
            Manage your personal profile, authentication credentials, security sessions, and administrative workspace roles.
          </p>
        </div>
      </header>

      {/* Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border-default overflow-x-auto scrollbar-none pb-px">
        {[
          { id: 'profile', label: 'Profile', icon: UserIcon },
          { id: 'security', label: 'Password & Security', icon: KeyRound },
          { id: 'sessions', label: 'Active Sessions', icon: Laptop },
          { id: 'preferences', label: 'Preferences', icon: Sliders },
          ...(isAdmin
            ? [{ id: 'admin', label: 'Team & User Admin', icon: Users }]
            : []),
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTab(tab.id as SettingsTab)}
              className={`flex items-center gap-2 px-4 py-3 text-sm font-semibold border-b-2 whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'border-brand-emerald text-brand-mint'
                  : 'border-transparent text-fm-text-muted hover:text-fm-text-primary hover:border-border-hover'
              }`}
            >
              <Icon size={16} />
              {tab.label}
              {tab.id === 'admin' && (
                <span className="ml-1.5 px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-brand-emerald/20 text-brand-mint border border-brand-emerald/30">
                  ADMIN
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: Profile Details */}
      {activeTab === 'profile' && (
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Card */}
          <div className="rounded-2xl border border-border-default bg-bg-card p-6 flex flex-col items-center text-center space-y-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-brand-emerald via-brand-forest to-[#047857] flex items-center justify-center text-white text-2xl font-bold shadow-lg">
                {initials}
              </div>
              <span className="absolute bottom-0 right-0 p-1.5 bg-bg-card rounded-full border border-border-default text-brand-mint">
                <Sparkles size={14} />
              </span>
            </div>

            <div>
              <h2 className="text-lg font-bold text-fm-text-primary">{profileName}</h2>
              <p className="text-xs text-fm-text-muted mt-0.5">{profileEmail}</p>
              <div className="mt-2.5 flex items-center justify-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold bg-brand-emerald/15 text-brand-mint border border-brand-emerald/30 uppercase">
                  {user?.role || 'admin'}
                </span>
                <span className="text-xs text-fm-text-muted">• Active Workspace</span>
              </div>
            </div>

            <div className="w-full pt-4 border-t border-border-default text-xs text-left space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-fm-text-muted">Account ID:</span>
                <button
                  type="button"
                  onClick={handleCopyId}
                  className="flex items-center gap-1 font-mono text-brand-mint hover:underline text-[11px]"
                >
                  {copiedId ? <Check size={12} /> : <Copy size={12} />}
                  <span>{copiedId ? 'Copied' : (user?.id || 'usr_flowmind_current').slice(0, 14) + '…'}</span>
                </button>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-fm-text-muted">Member Since:</span>
                <span className="text-fm-text-primary font-mono text-[11px]">September 2026</span>
              </div>
            </div>
          </div>

          {/* Edit Form */}
          <div className="lg:col-span-2 rounded-2xl border border-border-default bg-bg-card p-6 space-y-6">
            <div>
              <h2 className="text-base font-bold text-fm-text-primary">Personal Details</h2>
              <p className="text-xs text-fm-text-muted mt-0.5">
                Update your display name and email address associated with your FlowMind identity.
              </p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label="Full Name"
                value={profileName}
                onChange={(e) => setProfileName(e.target.value)}
                placeholder="Your full name"
                required
              />

              <Input
                label="Email Address"
                type="email"
                value={profileEmail}
                onChange={(e) => setProfileEmail(e.target.value)}
                placeholder="name@company.com"
                required
              />

              <div className="flex justify-end pt-2">
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </div>
        </section>
      )}

      {/* TAB 2: Password & Security */}
      {activeTab === 'security' && (
        <section className="max-w-2xl space-y-6">
          {/* Change Password Card */}
          <div className="rounded-2xl border border-border-default bg-bg-card p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-fm-text-primary">Change Password</h2>
              <p className="text-xs text-fm-text-muted mt-0.5">
                Ensure your workspace credentials use a strong, unique passphrase.
              </p>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div className="relative">
                <Input
                  label="Current Password"
                  type={showCurrent ? 'text' : 'password'}
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter current password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent(!showCurrent)}
                  className="absolute right-3 top-9 text-fm-text-muted hover:text-fm-text-primary p-1"
                >
                  {showCurrent ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <div className="relative">
                <Input
                  label="New Password"
                  type={showNew ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new strong password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-9 text-fm-text-muted hover:text-fm-text-primary p-1"
                >
                  {showNew ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>

              <Input
                label="Confirm New Password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm your new password"
                required
              />

              <div className="flex justify-end pt-2">
                <Button type="submit">Update Password</Button>
              </div>
            </form>
          </div>

          {/* Two-Factor Authentication */}
          <div className="rounded-2xl border border-border-default bg-bg-card p-6 flex items-start justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Shield size={16} className="text-brand-emerald" />
                <h3 className="text-sm font-bold text-fm-text-primary">
                  Two-Factor Authentication (2FA)
                </h3>
              </div>
              <p className="text-xs text-fm-text-muted max-w-md leading-relaxed">
                Add an extra layer of security requiring TOTP authenticator verification on login.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setTwoFactorEnabled(!twoFactorEnabled);
                toast.success(
                  twoFactorEnabled ? '2FA disabled.' : '2FA enabled. Authenticator app linked.'
                );
              }}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                twoFactorEnabled ? 'bg-brand-emerald' : 'bg-bg-elevated'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                  twoFactorEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: Active Sessions */}
      {activeTab === 'sessions' && (
        <section className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-fm-text-primary">Logged-In Sessions</h2>
              <p className="text-xs text-fm-text-muted mt-0.5">
                Review devices and browser sessions currently authenticated with your JWT credentials.
              </p>
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={handleRevokeAllOther}
              className="border-status-error/40 text-status-error hover:bg-status-error/15"
            >
              <LogOut size={14} />
              Revoke All Other Sessions
            </Button>
          </div>

          <div className="space-y-3">
            {sessions.map((sess) => (
              <div
                key={sess.id}
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-all ${
                  sess.isCurrent
                    ? 'border-brand-emerald/40 bg-brand-emerald/[0.04]'
                    : 'border-border-default bg-bg-card'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-bg-elevated text-brand-mint mt-0.5">
                    <Laptop size={18} />
                  </span>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-fm-text-primary">{sess.device}</h3>
                      {sess.isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-status-success/15 border border-status-success/30 text-status-success">
                          THIS DEVICE
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-fm-text-muted mt-0.5">
                      {sess.browser} • {sess.location}
                    </p>
                    <p className="text-[11px] font-mono text-fm-text-muted mt-1">
                      IP: {sess.ip} • <span className="text-brand-mint">{sess.lastActive}</span>
                    </p>
                  </div>
                </div>

                {!sess.isCurrent && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRevokeSession(sess.id)}
                    className="text-status-error hover:bg-status-error/10 hover:text-status-error self-end sm:self-center"
                  >
                    Revoke
                  </Button>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 4: Preferences */}
      {activeTab === 'preferences' && (
        <section className="max-w-2xl space-y-6">
          <div className="rounded-2xl border border-border-default bg-bg-card p-6 space-y-5">
            <div>
              <h2 className="text-base font-bold text-fm-text-primary">Workspace Preferences</h2>
              <p className="text-xs text-fm-text-muted mt-0.5">
                Configure notifications, telemetry thresholds, and execution automation policies.
              </p>
            </div>

            <div className="divide-y divide-border-default/60 text-sm space-y-4">
              <div className="flex items-center justify-between pt-4">
                <div>
                  <p className="font-semibold text-fm-text-primary">Weekly Analytics Digest</p>
                  <p className="text-xs text-fm-text-muted">Receive email updates on pipeline throughput and failures.</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.emailDigest}
                  onChange={(e) => setPrefs({ ...prefs, emailDigest: e.target.checked })}
                  className="h-4 w-4 rounded border-border-default bg-bg-input accent-[#10B981] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-4">
                <div>
                  <p className="font-semibold text-fm-text-primary">Incident Alerts Notification</p>
                  <p className="text-xs text-fm-text-muted">Immediate alert when a critical node halts execution.</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.errorAlerts}
                  onChange={(e) => setPrefs({ ...prefs, errorAlerts: e.target.checked })}
                  className="h-4 w-4 rounded border-border-default bg-bg-input accent-[#10B981] cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between pt-4">
                <div>
                  <p className="font-semibold text-fm-text-primary">Auto-Retry on Transient Failures</p>
                  <p className="text-xs text-fm-text-muted">Automatically retry network-related node failures up to 3 times.</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.autoRetry}
                  onChange={(e) => setPrefs({ ...prefs, autoRetry: e.target.checked })}
                  className="h-4 w-4 rounded border-border-default bg-bg-input accent-[#10B981] cursor-pointer"
                />
              </div>

              <div className="pt-4 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-fm-text-primary">Default Execution Timeout</p>
                  <p className="text-xs text-fm-text-muted">Maximum duration before an asynchronous pipeline is halted.</p>
                </div>
                <select
                  value={prefs.defaultTimeout}
                  onChange={(e) => setPrefs({ ...prefs, defaultTimeout: e.target.value })}
                  className="rounded-lg border border-border-default bg-bg-input px-3 py-1.5 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                >
                  <option value="30">30 seconds</option>
                  <option value="60">60 seconds</option>
                  <option value="120">120 seconds</option>
                  <option value="300">5 minutes</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-border-default">
              <Button type="button" onClick={() => toast.success('Preferences saved.')}>
                Save Preferences
              </Button>
            </div>
          </div>
        </section>
      )}

      {/* TAB 5: Admin User Management (Role Protected) */}
      {activeTab === 'admin' && (
        <>
          {!isAdmin ? (
            <div className="rounded-2xl border border-status-error/30 bg-status-error/10 p-8 text-center max-w-md mx-auto space-y-3">
              <ShieldAlert size={36} className="text-status-error mx-auto" />
              <h2 className="text-base font-bold text-fm-text-primary">Access Restricted</h2>
              <p className="text-xs text-fm-text-muted">
                Admin User Management requires administrator privileges. Your current role is{' '}
                <span className="font-mono font-bold text-fm-text-primary uppercase">{user?.role}</span>.
              </p>
            </div>
          ) : (
            <section className="space-y-6">
              {/* Admin Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-fm-text-primary">
                    Workspace Users & Role Administration
                  </h2>
                  <p className="text-xs text-fm-text-muted mt-0.5">
                    View active members, assign administrative roles, and govern workspace access.
                  </p>
                </div>

                <Button type="button" size="sm" onClick={() => setShowInviteModal(true)}>
                  <UserPlus size={15} />
                  Invite Member
                </Button>
              </div>

              {/* Filter Toolbar & Actions */}
              <div className="rounded-2xl border border-border-default bg-bg-card p-4 flex flex-col sm:flex-row items-center gap-3">
                <div className="relative flex-1 w-full">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-fm-text-muted"
                  />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name or email…"
                    className="w-full rounded-xl border border-border-default bg-bg-input py-2 pl-9 pr-4 text-xs text-fm-text-primary outline-none focus:border-brand-emerald"
                  />
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                  <select
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as 'all' | 'admin' | 'member' | 'viewer')}
                    className="w-full sm:w-auto rounded-xl border border-border-default bg-bg-input px-3.5 py-2 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                  >
                    <option value="all">All Roles</option>
                    <option value="admin">Admin</option>
                    <option value="member">Member</option>
                    <option value="viewer">Viewer</option>
                  </select>

                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void loadUsers()}
                    disabled={isLoadingUsers}
                    title="Refresh user list"
                    className="!px-2.5"
                  >
                    <RotateCcw size={14} className={isLoadingUsers ? 'animate-spin' : ''} />
                  </Button>
                </div>
              </div>

              {/* Error Alert */}
              {userError && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-status-error/30 bg-status-error/10 p-4"
                >
                  <div className="flex items-start gap-2.5 text-xs text-status-error">
                    <AlertCircle size={16} className="mt-0.5 shrink-0" />
                    <span>{userError}</span>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => void loadUsers()}
                    disabled={isLoadingUsers}
                  >
                    Retry
                  </Button>
                </div>
              )}

              {/* Users Table */}
              <div className="rounded-2xl border border-border-default bg-bg-card overflow-hidden shadow-sm">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border-default bg-bg-elevated/40 text-xs font-semibold uppercase tracking-wider text-fm-text-muted select-none">
                      <tr>
                        <th className="px-5 py-3.5">User</th>
                        <th className="px-4 py-3.5">Role</th>
                        <th className="px-4 py-3.5">Joined</th>
                        <th className="px-4 py-3.5">Role Assignment</th>
                        <th className="px-5 py-3.5 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-default/50 text-xs">
                      {isLoadingUsers ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-fm-text-muted">
                            <div className="flex flex-col items-center justify-center gap-2">
                              <Loader2 size={24} className="animate-spin text-brand-emerald" />
                              <p className="text-xs">Loading workspace users…</p>
                            </div>
                          </td>
                        </tr>
                      ) : filteredUsers.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-12 text-center text-fm-text-muted">
                            <Users size={28} className="mx-auto text-fm-text-muted/60 mb-2" />
                            <p className="text-sm font-semibold text-fm-text-primary">No users found</p>
                            <p className="text-xs mt-1">
                              {userSearch || roleFilter !== 'all'
                                ? 'No members match the active search or role filters.'
                                : 'No workspace members registered yet.'}
                            </p>
                          </td>
                        </tr>
                      ) : (
                        filteredUsers.map((u) => {
                          const userInitials = u.name
                            .split(' ')
                            .map((n) => n[0])
                            .join('')
                            .toUpperCase()
                            .slice(0, 2);

                          const isCurrentAccount = u.id === user?.id;
                          const isBeingUpdated = updatingUserId === u.id;

                          return (
                            <tr key={u.id} className="hover:bg-bg-elevated/35 transition-colors">
                              <td className="px-5 py-3.5">
                                <div className="flex items-center gap-3">
                                  <div className="w-8 h-8 rounded-full bg-brand-emerald/20 border border-brand-emerald/30 flex items-center justify-center font-bold text-brand-mint shrink-0">
                                    {userInitials}
                                  </div>
                                  <div>
                                    <div className="flex items-center gap-2">
                                      <p className="font-semibold text-fm-text-primary">{u.name}</p>
                                      {isCurrentAccount && (
                                        <span className="rounded bg-brand-emerald/15 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-brand-mint">
                                          You
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-fm-text-muted text-[11px] font-mono">{u.email}</p>
                                  </div>
                                </div>
                              </td>

                              <td className="px-4 py-3.5">
                                <span
                                  className={`inline-block px-2.5 py-0.5 rounded-full font-mono text-[11px] font-bold uppercase ${
                                    u.role === 'admin'
                                      ? 'bg-brand-emerald/20 text-brand-mint border border-brand-emerald/30'
                                      : u.role === 'member'
                                        ? 'bg-status-info/15 text-status-info border border-status-info/30'
                                        : 'bg-bg-elevated text-fm-text-muted border border-border-default'
                                  }`}
                                >
                                  {u.role}
                                </span>
                              </td>

                              <td className="px-4 py-3.5 text-fm-text-muted font-mono text-[11px]">
                                {new Date(u.createdAt).toLocaleDateString()}
                              </td>

                              <td className="px-4 py-3.5">
                                <div className="flex items-center gap-2">
                                  <select
                                    value={u.role}
                                    disabled={isBeingUpdated || (isCurrentAccount && u.role === 'admin')}
                                    onChange={(e) =>
                                      void handleUpdateUserRole(
                                        u.id,
                                        e.target.value as 'admin' | 'member' | 'viewer'
                                      )
                                    }
                                    className="rounded-lg border border-border-default bg-bg-input px-2.5 py-1 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer disabled:opacity-50"
                                  >
                                    <option value="admin">Admin</option>
                                    <option value="member">Member</option>
                                    <option value="viewer">Viewer</option>
                                  </select>
                                  {isBeingUpdated && (
                                    <Loader2 size={13} className="animate-spin text-brand-emerald" />
                                  )}
                                </div>
                              </td>

                              <td className="px-5 py-3.5 text-right">
                                <button
                                  type="button"
                                  disabled={isCurrentAccount}
                                  onClick={() => setDeletingUser({ id: u.id, name: u.name })}
                                  className={`p-1.5 rounded-lg transition-colors ${
                                    isCurrentAccount
                                      ? 'opacity-30 cursor-not-allowed text-fm-text-muted'
                                      : 'text-fm-text-muted hover:text-status-error hover:bg-status-error/15 cursor-pointer'
                                  }`}
                                  title={isCurrentAccount ? 'Cannot delete current account' : 'Remove User'}
                                >
                                  <Trash2 size={15} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* Delete User Confirmation Modal */}
          {deletingUser && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget && !isDeleting) setDeletingUser(null);
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                className="my-auto w-full max-w-md rounded-2xl border border-border-default bg-bg-card p-6 shadow-2xl space-y-4"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-status-error/15 text-status-error">
                    <Trash2 size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-fm-text-primary">
                      Remove Workspace User
                    </h3>
                    <p className="text-xs text-fm-text-muted mt-0.5">
                      This action will revoke all permissions immediately.
                    </p>
                  </div>
                </div>

                <p className="text-xs text-fm-text-secondary leading-relaxed bg-bg-elevated/40 p-3 rounded-xl border border-border-default">
                  Are you sure you want to remove <span className="font-semibold text-fm-text-primary">{deletingUser.name}</span> from this workspace? They will lose access to all workflows, agents, and platform resources.
                </p>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={isDeleting}
                    onClick={() => setDeletingUser(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isDeleting}
                    isLoading={isDeleting}
                    onClick={() => void handleConfirmDeleteUser()}
                    className="!bg-status-error hover:!bg-status-error/90 text-white"
                  >
                    Remove User
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Invite User Modal */}
          {showInviteModal && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
              onMouseDown={(e) => {
                if (e.target === e.currentTarget) setShowInviteModal(false);
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                className="my-auto w-full max-w-md rounded-2xl border border-border-default bg-bg-card p-6 shadow-2xl space-y-5"
              >
                <div className="flex items-center justify-between border-b border-border-default pb-3">
                  <h3 className="text-base font-bold text-fm-text-primary">
                    Invite Team Member
                  </h3>
                  <button
                    type="button"
                    onClick={() => setShowInviteModal(false)}
                    className="rounded-lg p-1 text-fm-text-muted hover:text-fm-text-primary"
                  >
                    <X size={18} />
                  </button>
                </div>

                <form onSubmit={handleInviteUser} className="space-y-4">
                  <Input
                    label="Full Name"
                    value={inviteForm.name}
                    onChange={(e) => setInviteForm({ ...inviteForm, name: e.target.value })}
                    placeholder="e.g. Alex Turner"
                    required
                  />

                  <Input
                    label="Email Address"
                    type="email"
                    value={inviteForm.email}
                    onChange={(e) => setInviteForm({ ...inviteForm, email: e.target.value })}
                    placeholder="alex@company.com"
                    required
                  />

                  <div>
                    <label className="block text-xs font-semibold uppercase tracking-wider text-fm-text-muted mb-1.5">
                      Role
                    </label>
                    <select
                      value={inviteForm.role}
                      onChange={(e) =>
                        setInviteForm({
                          ...inviteForm,
                          role: e.target.value as 'admin' | 'member' | 'viewer',
                        })
                      }
                      className="w-full rounded-xl border border-border-default bg-bg-input px-3.5 py-2.5 text-xs text-fm-text-primary outline-none focus:border-brand-emerald cursor-pointer"
                    >
                      <option value="member">Member (Can create workflows & agents)</option>
                      <option value="admin">Admin (Full workspace governance)</option>
                      <option value="viewer">Viewer (Read-only observation)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-border-default">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => setShowInviteModal(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" size="sm">
                      Send Invitation
                    </Button>
                  </div>
                </form>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
