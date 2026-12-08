import { useEffect, useState } from 'react';
import { Routes, Route, Link, NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import toast, { Toaster } from 'react-hot-toast';
import {
  Layers,
  LayoutDashboard,
  LogOut,
  Users,
  ClipboardList,
  Menu,
  X,
  ExternalLink,
  Sun,
  Moon,
  Settings,
  UserCog,
  ShieldCheck,
  BookmarkCheck,
  Instagram,
  Youtube,
  Linkedin,
  Facebook,
  Twitter,
  MapPin,
  Clock,
  Mail,
  Phone,
} from 'lucide-react';
import { useAuth, useTheme } from './context';
import { Brand, Spinner, UserAvatar } from './components';
import { Home, AuthPage, AwardsPage, NominatePage, MyNominations } from './customer';
import { AdminDashboard, AdminNominations, AdminAwards, AdminUsers, AdminAdmins } from './admin';
import { AccountSettings } from './settings';

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  return (
    <button
      type="button"
      className="icon-button theme-toggle"
      aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
      title={theme === 'dark' ? 'Light theme' : 'Dark theme'}
      onClick={toggleTheme}
    >
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
  );
}

function Protected({
  admin = false,
  creatorOnly = false,
}: {
  admin?: boolean;
  creatorOnly?: boolean;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user)
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`}
        replace
      />
    );
  if (admin && user.role !== 'admin') return <Navigate to="/my-nominations" replace />;
  if (creatorOnly && user.role === 'admin') return <Navigate to="/admin" replace />;
  return <Outlet />;
}

function ProfilePopoverMenu({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);
  if (!user) return null;

  const isAdmin = user.role === 'admin';
  return (
    <div
      className={open ? 'profile-menu open' : 'profile-menu'}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        className="avatar-trigger-btn"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
      </button>
      <div className="profile-popover" role="menu">
        <div className="profile-popover-card">
          <div className="profile-popover-head">
            <UserAvatar name={user.name} avatarUrl={user.avatarUrl} />
            <div className="profile-popover-meta">
              <strong>{user.name}</strong>
              <span className="profile-email">{user.email}</span>
            </div>
          </div>
          <div className="profile-popover-tags">
            <span className={`role-badge role-${user.role}`}>
              {isAdmin ? 'Administrator' : 'Creator'}
            </span>
            {user.twoFactorEnabled ? (
              <span className="twofa-mini-badge">
                <ShieldCheck size={12} /> 2FA On
              </span>
            ) : !isAdmin ? (
              <span className="profile-quota">{user.nominationCount} / 2 nominations</span>
            ) : null}
          </div>
          <div className="profile-popover-divider" />
          <div className="profile-popover-links">
            {isAdmin ? (
              <>
                <Link to="/admin" role="menuitem" onClick={() => setOpen(false)}>
                  <LayoutDashboard size={15} /> Admin console
                </Link>
                <Link to="/admin/admins" role="menuitem" onClick={() => setOpen(false)}>
                  <UserCog size={15} /> Manage admins
                </Link>
                <Link to="/admin/settings" role="menuitem" onClick={() => setOpen(false)}>
                  <Settings size={15} /> Account &amp; 2FA
                </Link>
              </>
            ) : (
              <>
                <Link to="/my-nominations" role="menuitem" onClick={() => setOpen(false)}>
                  <BookmarkCheck size={15} /> My nominations
                </Link>
                <Link to="/settings" role="menuitem" onClick={() => setOpen(false)}>
                  <Settings size={15} /> Profile &amp; settings
                </Link>
              </>
            )}
          </div>
          <div className="profile-popover-divider" />
          <button
            type="button"
            role="menuitem"
            className="profile-logout-btn"
            onClick={() => {
              setOpen(false);
              onLogout();
            }}
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}

function PublicLayout() {
  const { user, logout } = useAuth(),
    [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [location.pathname]);

  async function handleLogout() {
    try {
      await logout();
      toast.success('Signed out successfully.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="nav-wrap">
          <Brand />
          <nav className={open ? 'public-nav open' : 'public-nav'} aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>
            <NavLink to="/awards">Award categories</NavLink>
            {user && user.role !== 'admin' && (
              <NavLink to="/my-nominations">My nominations</NavLink>
            )}
            {user?.role === 'admin' && <NavLink to="/admin">Admin console</NavLink>}
            <a href="/#how-it-works">How it works</a>
          </nav>
          <div className="nav-actions">
            <ThemeToggle />
            {user ? (
              <ProfilePopoverMenu onLogout={handleLogout} />
            ) : (
              <>
                <Link className="nav-login" to="/login">
                  Sign in
                </Link>
                <Link className="button small" to="/register">
                  Get started
                </Link>
              </>
            )}
            <button
              className="icon-button menu-toggle"
              aria-label={open ? 'Close navigation' : 'Open navigation'}
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main id="main">
        <Outlet />
      </main>
      <footer className="site-footer">
        <div className="footer-grid">
          <div className="footer-brand-col">
            <Brand />
            <p className="footer-desc">
              One Creators Asia Impact Awards 2026 — India &amp; Asia&apos;s premier creator
              recognition, awards stage, expo, and networking platform.
            </p>
            <div className="footer-socials" aria-label="Social media presence">
              {[
                { label: 'Instagram', Icon: Instagram },
                { label: 'YouTube', Icon: Youtube },
                { label: 'LinkedIn', Icon: Linkedin },
                { label: 'X', Icon: Twitter },
                { label: 'Facebook', Icon: Facebook },
              ].map(({ label, Icon }) => (
                <span key={label} className="social-badge" title={label} aria-label={label}>
                  <Icon size={16} />
                </span>
              ))}
            </div>
          </div>

          <div className="footer-col">
            <h4>EVENT DETAILS</h4>
            <ul className="footer-info-list">
              <li>
                <MapPin size={15} />
                <div>
                  <strong>Location</strong>
                  <span>Chennai, Tamil Nadu</span>
                </div>
              </li>
              <li>
                <Clock size={15} />
                <div>
                  <strong>Expo Timings</strong>
                  <span>09:30 AM – 06:40 PM</span>
                </div>
              </li>
              <li>
                <Clock size={15} />
                <div>
                  <strong>Awards Gala</strong>
                  <span>03:00 PM – 07:30 PM</span>
                </div>
              </li>
            </ul>
          </div>

          <div className="footer-col">
            <h4>CONTACT DESK</h4>
            <ul className="footer-info-list">
              <li>
                <Mail size={15} />
                <div>
                  <strong>Honors &amp; Nominations</strong>
                  <span>honors@idiaone.com</span>
                </div>
              </li>
              <li>
                <Mail size={15} />
                <div>
                  <strong>Partners &amp; Media</strong>
                  <span>partners@idiaone.com · hi@idiaone.com</span>
                </div>
              </li>
              <li>
                <Phone size={15} />
                <div>
                  <strong>Enquiries</strong>
                  <span>+91 81388 35381</span>
                </div>
              </li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 One Creators Asia Impact Awards · Presented by IdiaOne Events</span>
          <span>Chennai · Tamil Nadu</span>
          <span>Honouring originality and community impact.</span>
        </div>
      </footer>
    </>
  );
}

function AdminLayout() {
  const { logout } = useAuth(),
    [open, setOpen] = useState(false);
  const location = useLocation();
  useEffect(() => setOpen(false), [location.pathname]);

  async function handleLogout() {
    try {
      await logout();
      toast.success('Signed out successfully.');
    } catch (e) {
      toast.error((e as Error).message);
    }
  }

  return (
    <div className="admin-layout">
      <a className="skip-link" href="#admin-main">
        Skip to content
      </a>
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Brand compact />
        <div className="workspace-label">OCAI MANAGEMENT</div>
        <nav aria-label="Admin navigation">
          {[
            { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
            { to: '/admin/nominations', label: 'Nominations', icon: ClipboardList },
            { to: '/admin/awards', label: 'Award categories', icon: Layers },
            { to: '/admin/users', label: 'Registered creators', icon: Users },
            { to: '/admin/admins', label: 'Manage admins', icon: UserCog },
            { to: '/admin/settings', label: 'Account & 2FA', icon: Settings },
          ].map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}>
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/">
            Visit home page <ExternalLink size={15} />
          </Link>
          <button className="sidebar-logout" onClick={handleLogout}>
            <LogOut size={17} /> Sign out
          </button>
        </div>
      </aside>
      <div className="admin-body">
        <header className="admin-header">
          <button
            className="icon-button menu-toggle"
            aria-label="Toggle admin navigation"
            onClick={() => setOpen(!open)}
          >
            <Menu />
          </button>
          <span>
            OCAI Awards <span className="header-slash">/</span> <strong>2026 Edition</strong>
          </span>
          <div className="admin-header-right">
            <ThemeToggle />
            <ProfilePopoverMenu onLogout={handleLogout} />
          </div>
        </header>
        <main id="admin-main" className="admin-main">
          <Outlet />
        </main>
        <footer className="admin-footer">
          One Creators Asia Impact Awards · IdiaOne Events <span>2026 Edition</span>
        </footer>
      </div>
    </div>
  );
}

export default function App() {
  const { theme } = useTheme();
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4200,
          style:
            theme === 'dark'
              ? {
                  background: '#241019',
                  color: '#f7eee4',
                  border: '1px solid rgba(224, 182, 108, 0.32)',
                  borderRadius: '12px',
                  fontSize: '0.86rem',
                  boxShadow: '0 18px 40px rgba(0, 0, 0, 0.45)',
                }
              : {
                  background: '#fffdfa',
                  color: '#320919',
                  border: '1px solid rgba(196, 146, 62, 0.34)',
                  borderRadius: '12px',
                  fontSize: '0.86rem',
                  boxShadow: '0 16px 36px rgba(45, 9, 24, 0.14)',
                },
          success: {
            iconTheme: { primary: '#c4923e', secondary: theme === 'dark' ? '#1b0b12' : '#fffdfa' },
          },
          error: {
            iconTheme: { primary: '#dc2638', secondary: '#ffffff' },
          },
        }}
      />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="awards" element={<AwardsPage />} />
          <Route path="login" element={<AuthPage />} />
          <Route path="register" element={<AuthPage register />} />
          <Route element={<Protected creatorOnly />}>
            <Route path="nominate/:awardId" element={<NominatePage />} />
            <Route path="my-nominations" element={<MyNominations />} />
          </Route>
          <Route element={<Protected />}>
            <Route path="settings" element={<AccountSettings />} />
          </Route>
          <Route
            path="*"
            element={
              <div className="not-found">
                <span className="eyebrow">404 · PAGE NOT FOUND</span>
                <h1>A different stage awaits.</h1>
                <p>This page could not be found.</p>
                <Link className="button" to="/">
                  Back to home
                </Link>
              </div>
            }
          />
        </Route>
        <Route element={<Protected admin />}>
          <Route path="admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="nominations" element={<AdminNominations />} />
            <Route path="awards" element={<AdminAwards />} />
            <Route path="users" element={<AdminUsers />} />
            <Route path="admins" element={<AdminAdmins />} />
            <Route path="settings" element={<AccountSettings embedded />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}
