import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Search,
  X,
  AlertCircle,
  Inbox,
} from 'lucide-react';
import type { Nomination } from './types';

export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <Link
      to="/"
      className={compact ? 'brand brand-compact' : 'brand'}
      aria-label="OCAI Awards 2026 home"
    >
      <img
        src="/images/ocai-logo.png"
        alt="One Creators Asia Impact Awards 2026 — Presented by IdiaOne Events"
        className="brand-logo"
        decoding="async"
      />
    </Link>
  );
}

export function Spinner() {
  return (
    <div className="loading" role="status">
      <LoaderCircle className="spin" /> Loading your workspace…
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

export function NominationDetails({ item }: { item: Nomination }) {
  return (
    <div className="nomination-details">
      <div className="detail-top">
        <span className="eyebrow">{item.awardTitle}</span>
        <Status value={item.status} />
      </div>
      <h3>{item.nomineeName}</h3>
      <code>{item.nominationId}</code>
      <dl>
        <div>
          <dt>Nominated for</dt>
          <dd>{item.nominateFor === 'self' ? 'Self' : 'Someone else'}</dd>
        </div>
        <div>
          <dt>Age group</dt>
          <dd>{item.ageGroup}</dd>
        </div>
        <div>
          <dt>Email address</dt>
          <dd>{item.email}</dd>
        </div>
        <div>
          <dt>Mobile number</dt>
          <dd>{item.mobile}</dd>
        </div>
        <div>
          <dt>Submitted</dt>
          <dd>{formatDate(item.createdAt)}</dd>
        </div>
        <div>
          <dt>Social profile</dt>
          <dd>
            <a href={item.socialUrl} target="_blank" rel="noopener noreferrer">
              View public profile
            </a>
          </dd>
        </div>
      </dl>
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
          <h4>Review remarks</h4>
          <p className="preserve">{item.remarks}</p>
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
