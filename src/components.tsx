import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Search,
  X,
  AlertCircle,
  Inbox,
  ExternalLink,
  Printer,
  MapPin,
  Video,
} from 'lucide-react';
import { ASSETS } from './assets';
import type { Nomination } from './types';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className={compact ? 'brand brand-compact' : 'brand'}
      aria-label="OCAI Awards 2026 home"
    >
      <img
        src={ASSETS['ocai-logo']}
        alt="One Creators Asia Impact Awards 2026 — Presented by IdiaOne Events"
        className="brand-logo"
        decoding="async"
      />
    </Link>
  );
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
}: {
  name?: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg';
}) {
  const cls = size === 'lg' ? 'avatar large' : size === 'sm' ? 'avatar small' : 'avatar';
  if (avatarUrl) {
    return <img src={avatarUrl} alt={name ?? 'Account avatar'} className={`${cls} avatar-img`} />;
  }
  return <span className={cls}>{(name ?? 'U').slice(0, 1).toUpperCase()}</span>;
}

export function Spinner() {
  return (
    <div className="page-container" role="status" aria-label="Loading">
      <div className="skeleton-stack">
        <div className="skeleton skeleton-line w-28 h-3" />
        <div className="skeleton skeleton-line w-60 h-8" />
        <div className="skeleton skeleton-line w-45 h-4" />
      </div>
      <AwardGridSkeleton count={3} />
    </div>
  );
}

export function AwardGridSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="award-grid" role="status" aria-label="Loading award categories">
      {Array.from({ length: count }).map((_, i) => (
        <div className="award-card skeleton-card" key={i} aria-hidden="true">
          <div className="award-card-top">
            <div className="skeleton skeleton-pill w-24" />
            <div className="skeleton skeleton-pill w-20" />
          </div>
          <div className="skeleton skeleton-line w-75 h-6" style={{ marginTop: 18 }} />
          <div className="skeleton skeleton-line w-100 h-4" style={{ marginTop: 12 }} />
          <div className="skeleton skeleton-line w-85 h-4" style={{ marginTop: 8 }} />
          <div className="skeleton skeleton-line w-55 h-3" style={{ marginTop: 18 }} />
          <div className="skeleton skeleton-line w-35 h-4" style={{ marginTop: 26 }} />
        </div>
      ))}
    </div>
  );
}

export function NominationsGridSkeleton({ count = 2 }: { count?: number }) {
  return (
    <div className="my-nominations" role="status" aria-label="Loading nominations">
      {Array.from({ length: count }).map((_, i) => (
        <div className="nomination-card skeleton-card" key={i} aria-hidden="true">
          <div className="nomination-card-head">
            <div className="skeleton skeleton-pill w-24" />
            <div className="skeleton skeleton-pill w-20" />
          </div>
          <div className="skeleton skeleton-line w-70 h-6" style={{ marginTop: 16 }} />
          <div className="skeleton skeleton-line w-50 h-4" style={{ marginTop: 10 }} />
          <div className="skeleton skeleton-line w-60 h-3" style={{ marginTop: 12 }} />
          <div className="skeleton skeleton-line w-100 h-4" style={{ marginTop: 18 }} />
          <div className="skeleton skeleton-line w-40 h-4" style={{ marginTop: 18 }} />
        </div>
      ))}
    </div>
  );
}

export function NominatePageSkeleton() {
  return (
    <div className="page-container nomination-page" role="status" aria-label="Loading nomination form">
      <div className="skeleton skeleton-line w-28 h-4" style={{ marginBottom: 18 }} />
      <div className="skeleton skeleton-line w-45 h-8" style={{ marginBottom: 10 }} />
      <div className="skeleton skeleton-line w-60 h-4" style={{ marginBottom: 32 }} />
      <div className="nomination-layout">
        <div className="nomination-summary skeleton-card" aria-hidden="true">
          <div className="skeleton" style={{ height: 150, borderRadius: 12, marginBottom: 18 }} />
          <div className="skeleton skeleton-line w-35 h-3" />
          <div className="skeleton skeleton-line w-80 h-6" style={{ marginTop: 12 }} />
          <div className="skeleton skeleton-line w-100 h-4" style={{ marginTop: 12 }} />
          <div className="skeleton skeleton-line w-90 h-4" style={{ marginTop: 8 }} />
        </div>
        <div className="nomination-form-card skeleton-card" aria-hidden="true">
          <div className="skeleton skeleton-line w-100 h-6" style={{ marginBottom: 24 }} />
          <div className="skeleton skeleton-line w-50 h-6" style={{ marginBottom: 14 }} />
          <div className="form-grid">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i}>
                <div className="skeleton skeleton-line w-35 h-3" style={{ marginBottom: 8 }} />
                <div className="skeleton skeleton-line w-100 h-10" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardSkeleton() {
  return (
    <div role="status" aria-label="Loading dashboard">
      <div className="skeleton-stack" style={{ marginBottom: 28 }}>
        <div className="skeleton skeleton-line w-24 h-3" />
        <div className="skeleton skeleton-line w-45 h-8" />
        <div className="skeleton skeleton-line w-55 h-4" />
      </div>
      <div className="stat-grid" aria-hidden="true">
        {Array.from({ length: 5 }).map((_, i) => (
          <div className="stat-card skeleton-card" key={i}>
            <div className="skeleton skeleton-box-sm" style={{ marginBottom: 16 }} />
            <div className="skeleton skeleton-line w-60 h-3" />
            <div className="skeleton skeleton-line w-35 h-8" style={{ marginTop: 12 }} />
          </div>
        ))}
      </div>
      <div className="dashboard-grid" aria-hidden="true">
        <div className="panel skeleton-card" style={{ padding: 26 }}>
          <div className="skeleton skeleton-line w-40 h-5" />
          <div className="skeleton skeleton-line w-55 h-3" style={{ marginTop: 8 }} />
          <div style={{ display: 'flex', gap: 28, alignItems: 'center', marginTop: 26 }}>
            <div className="skeleton skeleton-circle-lg" />
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="skeleton skeleton-line w-100 h-4" />
              <div className="skeleton skeleton-line w-100 h-4" />
              <div className="skeleton skeleton-line w-100 h-4" />
            </div>
          </div>
        </div>
        <div className="panel skeleton-card" style={{ padding: 26, minHeight: 240 }}>
          <div className="skeleton skeleton-line w-45 h-3" />
          <div className="skeleton skeleton-line w-75 h-8" style={{ marginTop: 18 }} />
          <div className="skeleton skeleton-line w-85 h-4" style={{ marginTop: 14 }} />
          <div className="skeleton skeleton-line w-40 h-10" style={{ marginTop: 28 }} />
        </div>
      </div>
      <div className="panel">
        <TableSkeleton rows={4} cols={4} />
      </div>
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="skeleton-table" role="status" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, r) => (
        <div className="skeleton-table-row" key={r} aria-hidden="true">
          {Array.from({ length: cols }).map((__, c) => (
            <div
              key={c}
              className={`skeleton skeleton-line h-4 ${c === 0 ? 'w-75' : 'w-55'}`}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export function SessionsSkeleton() {
  return (
    <div className="session-list" role="status" aria-label="Loading sessions">
      {Array.from({ length: 2 }).map((_, i) => (
        <div className="session-row" key={i} aria-hidden="true">
          <div className="skeleton skeleton-box-sm" />
          <div style={{ flex: 1 }}>
            <div className="skeleton skeleton-line w-60 h-4" />
            <div className="skeleton skeleton-line w-40 h-3" style={{ marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ProfileDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading profile details" aria-hidden="true">
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', marginBottom: 22 }}>
        <div className="skeleton skeleton-circle-md" />
        <div style={{ flex: 1 }}>
          <div className="skeleton skeleton-line w-45 h-5" />
          <div className="skeleton skeleton-line w-60 h-3" style={{ marginTop: 8 }} />
        </div>
      </div>
      <div className="skeleton skeleton-line w-100 h-10" style={{ marginBottom: 10 }} />
      <div className="skeleton skeleton-line w-100 h-10" />
    </div>
  );
}

export function ErrorBox({ message, retry }: { message: string; retry?: () => void }) {
  return (
    <div className="error-box" role="alert">
      <AlertCircle size={18} />
      <span>{message}</span>
      {retry && (
        <button className="text-button" onClick={retry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Empty({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">
        <Inbox size={26} />
      </span>
      <h3>{title}</h3>
      <p>{children}</p>
    </div>
  );
}

export function Status({ value }: { value: string }) {
  return (
    <span className={`status status-${value.toLowerCase()}`}>
      <span />
      {value}
    </span>
  );
}

export function PageHeading({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="page-heading">
      <div>
        <span className="eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {action}
    </div>
  );
}

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export function CustomSelect({
  value,
  onChange,
  options,
  placeholder = 'Select an option',
  ariaLabel,
  compact = false,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  ariaLabel?: string;
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const active = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className={`custom-select ${open ? 'open' : ''} ${compact ? 'compact' : ''}`}
    >
      <button
        type="button"
        className={`custom-select-trigger ${!active || active.value === '' ? 'is-placeholder' : ''}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{active ? active.label : placeholder}</span>
        <ChevronDown size={16} className="custom-select-chevron" />
      </button>
      {open && (
        <ul className="custom-select-menu" role="listbox" aria-label={ariaLabel}>
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <li key={opt.value} role="option" aria-selected={isSelected}>
                <button
                  type="button"
                  disabled={opt.disabled}
                  className={isSelected ? 'selected' : ''}
                  onClick={() => {
                    onChange(opt.value);
                    setOpen(false);
                  }}
                >
                  <span>{opt.label}</span>
                  {isSelected && <Check size={15} />}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  placeholder = 'Search…',
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className="search-box">
      <Search size={18} />
      <input
        aria-label={placeholder}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {value && (
        <button type="button" aria-label="Clear search" onClick={() => onChange('')}>
          <X size={16} />
        </button>
      )}
    </label>
  );
}

export function Pagination({
  data,
  onPage,
}: {
  data: { page: number; pages: number; total: number; limit: number };
  onPage: (page: number) => void;
}) {
  return (
    <div className="pagination">
      <span>
        {data.total
          ? `${(data.page - 1) * data.limit + 1}–${Math.min(data.page * data.limit, data.total)} of ${data.total}`
          : '0 results'}
      </span>
      <div>
        <button
          aria-label="Previous page"
          disabled={data.page <= 1}
          onClick={() => onPage(data.page - 1)}
        >
          <ChevronLeft size={18} />
        </button>
        <span>
          Page {data.page} of {Math.max(1, data.pages)}
        </span>
        <button
          aria-label="Next page"
          disabled={data.page >= data.pages}
          onClick={() => onPage(data.page + 1)}
        >
          <ChevronRight size={18} />
        </button>
      </div>
    </div>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    const previous = document.activeElement as HTMLElement;
    dialog.showModal();
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
      dialog.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby="modal-title"
    >
      <div className="modal-heading">
        <h2 id="modal-title">{title}</h2>
        <button className="icon-button" aria-label="Close dialog" onClick={onClose}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}

export function NominationTimeline({ status }: { status: Nomination['status'] }) {
  const decided = status === 'Accepted' || status === 'Rejected';
  return (
    <div className="nomination-timeline" aria-label="Nomination progress">
      <div className="timeline-step done">
        <span className="timeline-dot">
          <Check size={12} />
        </span>
        <span>Submitted</span>
      </div>
      <div className={`timeline-line ${decided ? 'done' : 'active'}`} />
      <div className={`timeline-step ${decided ? 'done' : 'active'}`}>
        <span className="timeline-dot">{decided ? <Check size={12} /> : '2'}</span>
        <span>Jury Review</span>
      </div>
      <div className={`timeline-line ${decided ? 'done' : ''}`} />
      <div
        className={`timeline-step ${
          status === 'Accepted' ? 'done' : status === 'Rejected' ? 'rejected' : ''
        }`}
      >
        <span className="timeline-dot">{decided ? <Check size={12} /> : '3'}</span>
        <span>{decided ? status : 'Decision'}</span>
      </div>
    </div>
  );
}

export function NominationDetails({
  item,
  allowPrint = false,
}: {
  item: Nomination;
  allowPrint?: boolean;
}) {
  const extraLinks = item.additionalLinks
    ? Object.entries(item.additionalLinks).filter(([, url]) => Boolean(url))
    : [];
  return (
    <div className="nomination-details">
      <div className="detail-top">
        <span className="eyebrow">{item.awardTitle}</span>
        <Status value={item.status} />
      </div>
      <div className="detail-identity">
        {item.photoUrl && (
          <img src={item.photoUrl} alt={item.nomineeName} className="detail-nominee-photo" />
        )}
        <div>
          <h3>{item.nomineeName}</h3>
          {item.creatorHandle && (
            <p className="detail-handle">@{item.creatorHandle.replace(/^@/, '')}</p>
          )}
          <code>{item.nominationId}</code>
        </div>
      </div>
      <NominationTimeline status={item.status} />
      <dl>
        <div>
          <dt>Nominated for</dt>
          <dd>{item.nominateFor === 'self' ? 'Self' : 'Someone else'}</dd>
        </div>
        <div>
          <dt>Age group</dt>
          <dd>{item.ageGroup} years</dd>
        </div>
        {item.gender && (
          <div>
            <dt>Gender</dt>
            <dd>{item.gender}</dd>
          </div>
        )}
        <div>
          <dt>Email address</dt>
          <dd>{item.email}</dd>
        </div>
        <div>
          <dt>Mobile number</dt>
          <dd>
            {item.mobile}
            {item.whatsappAvailable ? ' · WhatsApp' : ''}
          </dd>
        </div>
        {item.alternateMobile && (
          <div>
            <dt>Alternate mobile</dt>
            <dd>{item.alternateMobile}</dd>
          </div>
        )}
        {(item.city || item.state) && (
          <div>
            <dt>Location</dt>
            <dd>
              <MapPin size={13} style={{ display: 'inline', marginRight: 4 }} />
              {[item.city, item.state].filter(Boolean).join(', ')}
            </dd>
          </div>
        )}
        <div>
          <dt>Submitted</dt>
          <dd>{formatDate(item.createdAt)}</dd>
        </div>
        <div>
          <dt>{item.primaryPlatform || 'Primary social profile'}</dt>
          <dd>
            <a href={item.socialUrl} target="_blank" rel="noopener noreferrer">
              View public profile <ExternalLink size={12} style={{ display: 'inline' }} />
            </a>
          </dd>
        </div>
        {item.introVideoUrl && (
          <div>
            <dt>Intro / showcase video</dt>
            <dd>
              <a href={item.introVideoUrl} target="_blank" rel="noopener noreferrer">
                <Video size={13} style={{ display: 'inline', marginRight: 4 }} />
                Watch video
              </a>
            </dd>
          </div>
        )}
      </dl>
      {extraLinks.length > 0 && (
        <div className="detail-extra-links">
          <h4>Additional profiles</h4>
          <div className="link-chips">
            {extraLinks.map(([label, url]) => (
              <a
                key={label}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="link-chip"
              >
                {label} <ExternalLink size={12} />
              </a>
            ))}
          </div>
        </div>
      )}
      <h4>Creator introduction</h4>
      <p className="preserve">{item.bio}</p>
      {item.guardian && (
        <div className="guardian-detail">
          <h4>Parent / legal guardian</h4>
          <p>
            {item.guardian.name} · {item.guardian.relationship}
          </p>
          <p>
            {item.guardian.email} · {item.guardian.mobile}
          </p>
          <span className="check-line">
            <Check size={16} /> Guardian consent provided
          </span>
        </div>
      )}
      {item.remarks && (
        <div className="remarks">
          <h4>Jury review remarks</h4>
          <p className="preserve">{item.remarks}</p>
        </div>
      )}
      {allowPrint && (
        <div className="detail-print-bar">
          <button type="button" className="button secondary small" onClick={() => window.print()}>
            <Printer size={15} /> Print nomination pass
          </button>
        </div>
      )}
    </div>
  );
}

export function formatDate(value: string) {
  return new Date(value).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  });
}
