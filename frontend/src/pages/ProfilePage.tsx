import { useAuthStore } from '@/store/authStore';
import { UserRound, Mail, ShieldCheck, CalendarDays, Fingerprint, Copy } from 'lucide-react';
import toast from 'react-hot-toast';
import '@/styles/profile.css';

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const initials = user?.name
    ?.split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase() ?? '';
  const created = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
    : 'Not available';

  async function copyAccountId() {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      toast.success('Account ID copied.');
    } catch {
      toast.error('Could not copy account ID.');
    }
  }

  return (
    <div className="fm-profile-page mx-auto w-full max-w-[1400px] space-y-6 p-4 sm:p-6 xl:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-brand-emerald">Account</p>
          <h1 className="mt-1 text-3xl font-extrabold tracking-tight text-fm-text-primary">My Profile</h1>
          <p className="mt-2 text-sm text-fm-text-muted">
            Manage and review your account information.
          </p>
        </div>
      </header>
      <section className="fm-profile-card overflow-hidden rounded-2xl border bg-bg-card">
        <div className="fm-profile-cover h-36" />
        <div className="px-5 pb-6 sm:px-8 sm:pb-8">
          <div className="fm-profile-identity -mt-12 flex flex-wrap items-end justify-between gap-4">
            <div className="flex min-w-0 items-end gap-4">
              <div className="fm-profile-avatar flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-2xl border-4 text-2xl font-extrabold shadow-lg">
                {user?.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.name ? `${user.name} avatar` : 'Profile avatar'}
                    className="h-full w-full object-cover"
                  />
                ) : initials ? (
                  initials
                ) : (
                  <UserRound size={34} aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0 pb-1">
                <h2 className="truncate text-xl font-bold text-fm-text-primary">
                  {user?.name || 'Name not available'}
                </h2>
                <p className="mt-1 truncate text-sm text-fm-text-muted">
                  {user?.email || 'Email not available'}
                </p>
              </div>
            </div>
            <span className="fm-profile-role mb-1 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold">
              <span className="h-2 w-2 rounded-full" />
              {user?.role || 'Role not available'}
            </span>
          </div>
          <div className="fm-profile-info-grid mt-8 grid gap-4 sm:grid-cols-2">
            <div className="fm-profile-info-card rounded-xl border p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fm-text-muted">
                <UserRound size={15} /> Full name
              </div>
              <p className="mt-3 text-sm font-semibold text-fm-text-primary">{user?.name || 'Not available'}</p>
            </div>
            <div className="fm-profile-info-card rounded-xl border p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fm-text-muted">
                <Mail size={15} /> Email address
              </div>
              <p className="mt-3 break-all text-sm font-semibold text-fm-text-primary">{user?.email || 'Not available'}</p>
            </div>
            <div className="fm-profile-info-card rounded-xl border p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fm-text-muted">
                <ShieldCheck size={15} /> Account role
              </div>
              <p className="mt-3 text-sm font-semibold capitalize text-fm-text-primary">{user?.role || 'Not available'}</p>
            </div>
            <div className="fm-profile-info-card rounded-xl border p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fm-text-muted">
                <CalendarDays size={15} /> Member since
              </div>
              <p className="mt-3 text-sm font-semibold text-fm-text-primary">{created}</p>
            </div>
            <div className="fm-profile-info-card rounded-xl border p-5 sm:col-span-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-fm-text-muted">
                <Fingerprint size={15} /> Account ID
              </div>
              <div className="mt-3 flex items-center justify-between gap-3">
                <p className="break-all font-mono text-xs text-fm-text-secondary">
                  {user?.id || 'Not available'}
                </p>
                <button
                  type="button"
                  onClick={() => void copyAccountId()}
                  disabled={!user?.id}
                  aria-label="Copy account ID"
                  title="Copy account ID"
                  className="fm-profile-copy shrink-0 rounded-lg border p-2 transition disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Copy size={15} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
