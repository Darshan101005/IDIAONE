import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import toast from 'react-hot-toast';
import {
  Camera,
  Check,
  Copy,
  Download,
  KeyRound,
  Laptop,
  LogOut,
  ShieldCheck,
  ShieldOff,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from './context';
import { api, send, uploadFile, RequestError } from './api';
import { PageHeading, UserAvatar, formatDate } from './components';
import type { SessionItem, User } from './types';

const INDIAN_STATES = [
  '',
  'Andhra Pradesh',
  'Arunachal Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Delhi',
  'Goa',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jammu & Kashmir',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Manipur',
  'Meghalaya',
  'Mizoram',
  'Nagaland',
  'Odisha',
  'Puducherry',
  'Punjab',
  'Rajasthan',
  'Sikkim',
  'Tamil Nadu',
  'Telangana',
  'Tripura',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
  'Other / International',
];

export function AccountSettings({ embedded = false }: { embedded?: boolean }) {
  const { user, setUser } = useAuth();
  const [tab, setTab] = useState<'profile' | '2fa' | 'security'>('profile');

  // Profile state
  const [profile, setProfile] = useState({
    name: user?.name ?? '',
    phone: user?.phone ?? '',
    state: user?.state ?? '',
    city: user?.city ?? '',
    creatorHandle: user?.creatorHandle ?? '',
    socialUrl: user?.socialUrl ?? '',
    bio: user?.bio ?? '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  // Password state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  // Sessions state
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);

  // 2FA state
  const [setupData, setSetupData] = useState<{
    qrDataUrl: string;
    manualKey: string;
    issuer: string;
  } | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [disableForm, setDisableForm] = useState({ password: '', code: '' });
  const [twoFaBusy, setTwoFaBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name ?? '',
      phone: user.phone ?? '',
      state: user.state ?? '',
      city: user.city ?? '',
      creatorHandle: user.creatorHandle ?? '',
      socialUrl: user.socialUrl ?? '',
      bio: user.bio ?? '',
    });
  }, [user]);

  async function loadSessions() {
    setLoadingSessions(true);
    try {
      const res = await api<{ sessions: SessionItem[] }>('/auth/sessions');
      setSessions(res.sessions);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setLoadingSessions(false);
    }
  }

  useEffect(() => {
    if (tab === 'security') loadSessions();
  }, [tab]);

  async function handleAvatarSelect(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Please choose an image smaller than 5 MB.');
      return;
    }
    setUploadingAvatar(true);
    try {
      const res = await uploadFile<{ user: User }>('/profile/avatar', file);
      setUser(res.user);
      toast.success('Profile photo updated.');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploadingAvatar(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  }

  async function handleRemoveAvatar() {
    setUploadingAvatar(true);
    try {
      const res = await api<{ user: User }>('/profile/avatar', send('DELETE'));
      setUser(res.user);
      toast.success('Profile photo removed.');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploadingAvatar(false);
    }
  }

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api<{ user: User }>('/profile', send('PATCH', profile));
      setUser(res.user);
      toast.success('Profile saved.');
    } catch (err) {
      const msg =
        err instanceof RequestError && err.details
          ? err.details.map((d) => `${d.field}: ${d.message}`).join(' ')
          : (err as Error).message;
      toast.error(msg);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(e: FormEvent) {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      toast.error('New password and confirmation do not match.');
      return;
    }
    setSavingPw(true);
    try {
      await api(
        '/profile/password',
        send('POST', {
          currentPassword: pwForm.currentPassword,
          newPassword: pwForm.newPassword,
        }),
      );
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated. Other sessions have been signed out.');
      loadSessions();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSavingPw(false);
    }
  }

  async function handleRevokeOtherSessions() {
    try {
      const res = await api<{ revoked: number }>('/auth/sessions', send('DELETE'));
      toast.success(
        res.revoked
          ? `Signed out ${res.revoked} other active session${res.revoked > 1 ? 's' : ''}.`
          : 'No other active sessions found.',
      );
      loadSessions();
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  async function startTwoFaSetup() {
    setTwoFaBusy(true);
    setRecoveryCodes([]);
    try {
      const res = await api<{ qrDataUrl: string; manualKey: string; issuer: string }>(
        '/profile/2fa/setup',
        send('POST'),
      );
      setSetupData(res);
      setVerifyCode('');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setTwoFaBusy(false);
    }
  }

  async function confirmTwoFa(e: FormEvent) {
    e.preventDefault();
    setTwoFaBusy(true);
    try {
      const res = await api<{ user: User; recoveryCodes: string[] }>(
        '/profile/2fa/verify',
        send('POST', { code: verifyCode }),
      );
      setUser(res.user);
      setSetupData(null);
      setVerifyCode('');
      setRecoveryCodes(res.recoveryCodes);
      toast.success('Two-factor authentication is now enabled!');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setTwoFaBusy(false);
    }
  }

  async function disableTwoFa(e: FormEvent) {
    e.preventDefault();
    setTwoFaBusy(true);
    try {
      const res = await api<{ user: User }>('/profile/2fa/disable', send('POST', disableForm));
      setUser(res.user);
      setDisableForm({ password: '', code: '' });
      setRecoveryCodes([]);
      toast.success('Two-factor authentication disabled.');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setTwoFaBusy(false);
    }
  }

  function downloadRecoveryCodes() {
    const text = [
      'OCAI Awards 2026 — Two-Factor Authentication Recovery Codes',
      `Account: ${user?.email}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      'Each recovery code can be used once if you lose access to your authenticator app:',
      ...recoveryCodes,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'ocai-2026-recovery-codes.txt';
    a.click();
    URL.revokeObjectURL(url);
  }

  const content = (
    <>
      <PageHeading
        eyebrow="ACCOUNT & SECURITY"
        title="Profile & settings"
        description="Manage your public profile details, avatar, password, active devices, and two-factor authentication."
      />

      <div className="settings-tabs" role="tablist" aria-label="Settings sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'profile'}
          className={tab === 'profile' ? 'selected' : ''}
          onClick={() => setTab('profile')}
        >
          <UserIcon size={16} /> Profile details
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === '2fa'}
          className={tab === '2fa' ? 'selected' : ''}
          onClick={() => setTab('2fa')}
        >
          <ShieldCheck size={16} /> Two-factor auth (2FA)
          {user?.twoFactorEnabled && <span className="tab-dot" aria-label="Active" />}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'security'}
          className={tab === 'security' ? 'selected' : ''}
          onClick={() => setTab('security')}
        >
          <KeyRound size={16} /> Password &amp; sessions
        </button>
      </div>

      {tab === 'profile' && (
        <div className="settings-grid">
          <section className="panel settings-card">
            <div className="settings-avatar-row">
              <UserAvatar name={user?.name} avatarUrl={user?.avatarUrl} size="lg" />
              <div className="settings-avatar-actions">
                <h3>{user?.name}</h3>
                <p className="muted">
                  {user?.email} · {user?.role === 'admin' ? 'Administrator' : 'Creator'}
                </p>
                <div className="avatar-btn-group">
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    onChange={handleAvatarSelect}
                  />
                  <button
                    type="button"
                    className="button secondary small"
                    disabled={uploadingAvatar}
                    onClick={() => fileRef.current?.click()}
                  >
                    <Camera size={15} /> {uploadingAvatar ? 'Uploading…' : 'Upload photo'}
                  </button>
                  {user?.avatarUrl && (
                    <button
                      type="button"
                      className="button-danger-ghost"
                      disabled={uploadingAvatar}
                      onClick={handleRemoveAvatar}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  )}
                </div>
                <small className="muted">
                  PNG, JPG, or WEBP up to 5 MB. Hosted securely via CDN.
                </small>
              </div>
            </div>

            <form onSubmit={handleSaveProfile} className="form-stack" style={{ marginTop: 26 }}>
              <div className="form-grid">
                <label>
                  Full name
                  <input
                    required
                    minLength={2}
                    maxLength={80}
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                  />
                </label>
                <label>
                  Mobile number
                  <input
                    type="tel"
                    maxLength={16}
                    placeholder="+919876543210"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  />
                </label>
                <label>
                  State / Region
                  <select
                    value={profile.state}
                    onChange={(e) => setProfile({ ...profile, state: e.target.value })}
                  >
                    <option value="">Select state</option>
                    {INDIAN_STATES.filter(Boolean).map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  City
                  <input
                    maxLength={80}
                    placeholder="e.g. Chennai"
                    value={profile.city}
                    onChange={(e) => setProfile({ ...profile, city: e.target.value })}
                  />
                </label>
                {user?.role !== 'admin' && (
                  <>
                    <label>
                      Creator handle / profile name
                      <input
                        maxLength={80}
                        placeholder="@yourhandle"
                        value={profile.creatorHandle}
                        onChange={(e) => setProfile({ ...profile, creatorHandle: e.target.value })}
                      />
                    </label>
                    <label>
                      Primary social or portfolio URL
                      <input
                        type="url"
                        maxLength={500}
                        placeholder="https://instagram.com/yourhandle"
                        value={profile.socialUrl}
                        onChange={(e) => setProfile({ ...profile, socialUrl: e.target.value })}
                      />
                    </label>
                  </>
                )}
              </div>
              <label>
                Short bio
                <textarea
                  rows={4}
                  maxLength={600}
                  placeholder={
                    user?.role === 'admin'
                      ? 'Short editorial or jury bio (optional)'
                      : 'Tell us briefly about your work — automatically pre-fills self nominations.'
                  }
                  value={profile.bio}
                  onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
                />
                <small className="character-count">{profile.bio.length} / 600 characters</small>
              </label>
              <div>
                <button className="button" disabled={savingProfile}>
                  {savingProfile ? 'Saving…' : 'Save changes'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {tab === '2fa' && (
        <section className="panel settings-card">
          <div className="twofa-header">
            <div>
              <span className="eyebrow">AUTHENTICATOR APP (TOTP)</span>
              <h2>Two-factor authentication</h2>
              <p className="muted">
                Protect your account with a 6-digit verification code from Google Authenticator,
                Authy, Microsoft Authenticator, or 1Password every time you sign in.
              </p>
            </div>
            <span className={`twofa-pill ${user?.twoFactorEnabled ? 'on' : 'off'}`}>
              {user?.twoFactorEnabled ? (
                <>
                  <ShieldCheck size={15} /> Active
                </>
              ) : (
                <>
                  <ShieldOff size={15} /> Not enabled
                </>
              )}
            </span>
          </div>

          {recoveryCodes.length > 0 && (
            <div className="recovery-box">
              <h3>Save your recovery backup codes</h3>
              <p>
                Store these 8 single-use codes in a safe place. You will not be able to view them
                again. Each code lets you sign in once if you lose your authenticator device.
              </p>
              <div className="recovery-grid">
                {recoveryCodes.map((code) => (
                  <code key={code}>{code}</code>
                ))}
              </div>
              <div className="recovery-actions">
                <button
                  type="button"
                  className="button secondary small"
                  onClick={() => {
                    navigator.clipboard.writeText(recoveryCodes.join('\n'));
                    toast.success('Recovery codes copied to clipboard.');
                  }}
                >
                  <Copy size={15} /> Copy all
                </button>
                <button type="button" className="button small" onClick={downloadRecoveryCodes}>
                  <Download size={15} /> Download .txt
                </button>
              </div>
            </div>
          )}

          {!user?.twoFactorEnabled ? (
            !setupData ? (
              <div style={{ marginTop: 22 }}>
                <button
                  type="button"
                  className="button"
                  disabled={twoFaBusy}
                  onClick={startTwoFaSetup}
                >
                  <ShieldCheck size={17} />
                  {twoFaBusy ? 'Preparing setup…' : 'Enable two-factor authentication'}
                </button>
              </div>
            ) : (
              <div className="twofa-setup-grid">
                <div className="twofa-qr-panel">
                  <img
                    src={setupData.qrDataUrl}
                    alt="Scan this QR code with your authenticator app"
                    className="twofa-qr-img"
                  />
                  <small className="muted">Or enter this setup key manually:</small>
                  <div className="manual-key-row">
                    <code>{setupData.manualKey}</code>
                    <button
                      type="button"
                      className="icon-button"
                      aria-label="Copy setup key"
                      onClick={() => {
                        navigator.clipboard.writeText(setupData.manualKey);
                        toast.success('Setup key copied.');
                      }}
                    >
                      <Copy size={15} />
                    </button>
                  </div>
                </div>
                <form onSubmit={confirmTwoFa} className="form-stack">
                  <h3>Step 2 · Verify your app</h3>
                  <p className="muted">
                    Scan the QR code in your authenticator app, then enter the 6-digit code shown to
                    activate 2FA.
                  </p>
                  <label>
                    6-digit verification code
                    <input
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      required
                      minLength={6}
                      maxLength={8}
                      placeholder="000000"
                      className="otp-input"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                    />
                  </label>
                  <div className="avatar-btn-group">
                    <button className="button" disabled={twoFaBusy}>
                      <Check size={16} /> {twoFaBusy ? 'Verifying…' : 'Verify & activate 2FA'}
                    </button>
                    <button
                      type="button"
                      className="button secondary"
                      onClick={() => setSetupData(null)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )
          ) : (
            <form onSubmit={disableTwoFa} className="form-stack twofa-disable-box">
              <h3>Disable two-factor authentication</h3>
              <p className="muted">
                Enter your current password and a valid 6-digit authenticator code (or recovery
                code) to turn off 2FA.
              </p>
              <div className="form-grid">
                <label>
                  Current password
                  <input
                    type="password"
                    required
                    value={disableForm.password}
                    onChange={(e) => setDisableForm({ ...disableForm, password: e.target.value })}
                    placeholder="Enter current password"
                  />
                </label>
                <label>
                  Authenticator or recovery code
                  <input
                    required
                    value={disableForm.code}
                    onChange={(e) => setDisableForm({ ...disableForm, code: e.target.value })}
                    placeholder="123456 or XXXX-XXXX"
                  />
                </label>
              </div>
              <div>
                <button type="submit" className="button-danger" disabled={twoFaBusy}>
                  <ShieldOff size={16} /> {twoFaBusy ? 'Disabling…' : 'Disable 2FA'}
                </button>
              </div>
            </form>
          )}
        </section>
      )}

      {tab === 'security' && (
        <div className="security-stack">
          <section className="panel settings-card">
            <h2>Change password</h2>
            <p className="muted" style={{ marginTop: 4, marginBottom: 20 }}>
              Updating your password automatically signs out all other active devices.
            </p>
            <form onSubmit={handleChangePassword} className="form-stack">
              <label>
                Current password
                <input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  placeholder="Enter your current password"
                />
              </label>
              <div className="form-grid">
                <label>
                  New password
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    placeholder="Minimum 8 characters"
                  />
                </label>
                <label>
                  Confirm new password
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    value={pwForm.confirmPassword}
                    onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                    placeholder="Re-enter new password"
                  />
                </label>
              </div>
              <div>
                <button className="button" disabled={savingPw}>
                  {savingPw ? 'Updating…' : 'Update password'}
                </button>
              </div>
            </form>
          </section>

          <section className="panel settings-card">
            <div className="twofa-header">
              <div>
                <h2>Active sessions</h2>
                <p className="muted">Devices currently signed in to your account.</p>
              </div>
              <button
                type="button"
                className="button secondary small"
                onClick={handleRevokeOtherSessions}
              >
                <LogOut size={15} /> Sign out other devices
              </button>
            </div>
            <div className="session-list">
              {loadingSessions ? (
                <p className="muted">Loading sessions…</p>
              ) : (
                sessions.map((s) => (
                  <div key={s.id} className="session-row">
                    <span className="session-icon">
                      <Laptop size={18} />
                    </span>
                    <div className="session-info">
                      <strong>
                        {s.userAgent.slice(0, 72)}
                        {s.current && <span className="current-session-tag">This device</span>}
                      </strong>
                      <small>
                        IP: {s.ip} · Signed in {formatDate(s.createdAt)}
                      </small>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );

  return embedded ? content : <div className="page-container">{content}</div>;
}
