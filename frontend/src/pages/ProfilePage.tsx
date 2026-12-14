import { useAuthStore } from '@/store/authStore';
import { UserRound, Mail, ShieldCheck, CalendarDays, Fingerprint, Copy, ArrowUpRight } from 'lucide-react';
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
      <header className="fm-profile-page-heading">
        <div>
          <p className="fm-profile-eyebrow">ACCOUNT <span>/</span> PROFILE</p>
          <h1>My Profile</h1>
          <p>Review your personal details and account information.</p>
        </div>
      </header>

      <section className="fm-profile-hero" aria-labelledby="profile-identity-title">
        <div className="fm-profile-avatar">
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.name ? `${user.name} avatar` : 'Profile avatar'}
            />
          ) : initials ? (
            initials
          ) : (
            <UserRound size={34} aria-hidden="true" />
          )}
        </div>
        <div className="fm-profile-identity">
          <span className="fm-profile-identity-label">YOUR ACCOUNT</span>
          <h2 id="profile-identity-title">{user?.name || 'Name not available'}</h2>
          <p className="fm-profile-email"><Mail size={15} />{user?.email || 'Email not available'}</p>
        </div>
        <div className="fm-profile-hero-meta">
          <span className="fm-profile-role"><i /><ShieldCheck size={14} />{user?.role || 'Role not available'}</span>
          <span className="fm-profile-member"><CalendarDays size={14} /> Member since {created}</span>
        </div>
      </section>

      <section className="fm-profile-account-section" aria-labelledby="account-details-title">
        <div className="fm-profile-section-heading">
          <div>
            <p className="fm-profile-eyebrow">ACCOUNT OVERVIEW</p>
            <h2 id="account-details-title">Account information</h2>
          </div>
          <span>Your FlowMind identity</span>
        </div>

        <div className="fm-profile-info-grid">
          <article className="fm-profile-info-card">
            <span className="fm-profile-info-icon"><UserRound size={17} /></span>
            <div><p>Full name</p><strong>{user?.name || 'Not available'}</strong></div>
            <ArrowUpRight size={15} className="fm-profile-info-arrow" aria-hidden="true" />
          </article>
          <article className="fm-profile-info-card">
            <span className="fm-profile-info-icon is-blue"><Mail size={17} /></span>
            <div><p>Email address</p><strong className="break-all">{user?.email || 'Not available'}</strong></div>
            <ArrowUpRight size={15} className="fm-profile-info-arrow" aria-hidden="true" />
          </article>
          <article className="fm-profile-info-card">
            <span className="fm-profile-info-icon is-cyan"><ShieldCheck size={17} /></span>
            <div><p>Account role</p><strong className="capitalize">{user?.role || 'Not available'}</strong></div>
            <ArrowUpRight size={15} className="fm-profile-info-arrow" aria-hidden="true" />
          </article>
          <article className="fm-profile-info-card">
            <span className="fm-profile-info-icon"><CalendarDays size={17} /></span>
            <div><p>Member since</p><strong>{created}</strong></div>
            <ArrowUpRight size={15} className="fm-profile-info-arrow" aria-hidden="true" />
          </article>
        </div>

        <article className="fm-profile-id-card">
          <div className="fm-profile-id-heading">
            <span className="fm-profile-info-icon is-cyan"><Fingerprint size={17} /></span>
            <div><p>Account ID</p><span>Unique identifier for your FlowMind account</span></div>
          </div>
          <div className="fm-profile-id-value">
            <code>{user?.id || 'Not available'}</code>
            <button
              type="button"
              onClick={() => void copyAccountId()}
              disabled={!user?.id}
              aria-label="Copy account ID"
              title="Copy account ID"
              className="fm-profile-copy"
            >
              <Copy size={15} /><span>Copy ID</span>
            </button>
          </div>
        </article>
      </section>
    </div>
  );
}
