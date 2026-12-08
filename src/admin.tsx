import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Users,
  ClipboardList,
  Clock3,
  CheckCircle2,
  XCircle,
  Plus,
  Eye,
  Pencil,
  ShieldCheck,
  ShieldOff,
  BarChart3,
  ArrowUpRight,
  Download,
  Trash2,
  UserCog,
  Activity,
} from 'lucide-react';
import { ASSETS } from './assets';
import { api, queryString, send, RequestError } from './api';
import { useDebounce, useResource } from './hooks';
import {
  AdminDashboardSkeleton,
  CustomSelect,
  Empty,
  ErrorBox,
  Modal,
  NominationDetails,
  PageHeading,
  Pagination,
  ProfileDetailSkeleton,
  SearchBox,
  Status,
  TableSkeleton,
  UserAvatar,
  formatDate,
} from './components';
import type { AdminUserItem, Award, Nomination, PageData, Stats, User } from './types';

function formatAuditLabel(action: string) {
  const map: Record<string, string> = {
    'nomination.review': 'Reviewed nomination',
    'admin.create': 'Added administrator',
    'admin.update': 'Updated administrator',
    'admin.delete': 'Removed administrator',
  };
  return map[action] ?? action;
}

export function AdminDashboard() {
  const { data, error, loading, reload } = useResource<Stats>('/admin/dashboard');
  if (loading) return <AdminDashboardSkeleton />;
  if (error) return <ErrorBox message={error} retry={reload} />;
  if (!data) return null;
  const cards = [
    { label: 'Registered creators', value: data.users, icon: Users, tone: 'plum' },
    { label: 'Total nominations', value: data.total, icon: ClipboardList, tone: 'gold' },
    { label: 'Pending review', value: data.pending, icon: Clock3, tone: 'amber' },
    { label: 'Accepted', value: data.accepted, icon: CheckCircle2, tone: 'green' },
    { label: 'Rejected', value: data.rejected, icon: XCircle, tone: 'rose' },
  ];
  return (
    <>
      <PageHeading
        eyebrow="THE BIG PICTURE"
        title="Every impact starts here."
        description="Live overview of OCAI 2026 nominations, jury reviews, and platform administration."
        action={
          <div className="avatar-btn-group">
            <Link to="/admin/admins" className="button secondary">
              <UserCog size={16} /> Manage admins ({data.admins ?? 1})
            </Link>
            <Link to="/admin/nominations" className="button">
              Review nominations
            </Link>
          </div>
        }
      />
      <div className="stat-grid">
        {cards.map(({ label, value, icon: Icon, tone }) => (
          <article className="stat-card" key={label}>
            <span className={`stat-icon ${tone}`}>
              <Icon size={21} />
            </span>
            <span className="stat-label">{label}</span>
            <strong>{value.toLocaleString()}</strong>
          </article>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Nomination activity</h2>
              <p>A clear view of your review pipeline.</p>
            </div>
            <BarChart3 size={22} />
          </div>
          <div className="pipeline">
            <div className="pipeline-total">
              <strong>{data.total}</strong>
              <span>Total submissions</span>
            </div>
            <div className="pipeline-bars">
              {[
                { label: 'Pending', value: data.pending },
                { label: 'Accepted', value: data.accepted },
                { label: 'Rejected', value: data.rejected },
              ].map((s) => (
                <div className="pipeline-row" key={s.label}>
                  <div>
                    <span>{s.label}</span>
                    <strong>{s.value}</strong>
                  </div>
                  <div className={`pipeline-track ${s.label.toLowerCase()}`}>
                    <span style={{ width: `${data.total ? (s.value / data.total) * 100 : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
        <section className="spotlight-panel">
          <img src={ASSETS['stage-02']} alt="" aria-hidden="true" className="spotlight-bg" />
          <div className="spotlight-content">
            <span className="eyebrow">A STAGE FOR EVERY VOICE</span>
            <h2>
              {data.awards} active
              <br />
              award categories.
            </h2>
            <p>Keep the collection relevant, clear, and ready for the next great story.</p>
            <Link to="/admin/awards" className="button light">
              Manage categories <ArrowUpRight size={16} />
            </Link>
          </div>
        </section>
      </div>
      <div className="dashboard-bottom-grid">
        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Latest nominations</h2>
              <p>The newest stories waiting to be discovered.</p>
            </div>
            <Link className="text-button" to="/admin/nominations">
              View all
            </Link>
          </div>
          {data.recent.length ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nominee</th>
                    <th>Award category</th>
                    <th>Submitted</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((n) => (
                    <tr key={n._id}>
                      <td>
                        <div className="user-cell">
                          <UserAvatar name={n.nomineeName} avatarUrl={n.photoUrl} size="sm" />
                          <div>
                            <strong>{n.nomineeName}</strong>
                            <small>{n.nominationId.slice(0, 19)}…</small>
                          </div>
                        </div>
                      </td>
                      <td>{n.awardTitle}</td>
                      <td>{formatDate(n.createdAt)}</td>
                      <td>
                        <Status value={n.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty title="The stage is ready">
              New nominations will appear here as creators submit their stories.
            </Empty>
          )}
        </section>

        <section className="panel">
          <div className="panel-heading">
            <div>
              <h2>Recent admin activity</h2>
              <p>Audited actions across the platform.</p>
            </div>
            <Activity size={20} />
          </div>
          {data.activities?.length ? (
            <div className="audit-list">
              {data.activities.map((item) => (
                <div className="audit-row" key={item._id}>
                  <strong>{formatAuditLabel(item.action)}</strong>
                  <small>
                    by {item.actor?.name ?? 'Administrator'} · {formatDate(item.createdAt)}
                  </small>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '0 24px 28px' }}>
              <p className="muted" style={{ fontSize: '0.82rem' }}>
                Reviews and administrator updates will be logged here.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export function AdminNominations() {
  const [search, setSearch] = useState(''),
    [status, setStatus] = useState(''),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<Nomination | null>(null),
    [reviewStatus, setReviewStatus] = useState('Pending'),
    [remarks, setRemarks] = useState(''),
    [saving, setSaving] = useState(false),
    debounced = useDebounce(search);
  const { data, error, loading, reload } = useResource<PageData<Nomination>>(
    `/admin/nominations?${queryString({ page, search: debounced, status, limit: 10 })}`,
  );
  function open(n: Nomination) {
    setSelected(n);
    setReviewStatus(n.status);
    setRemarks(n.remarks);
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await api(
        `/admin/nominations/${selected._id}/status`,
        send('PATCH', { status: reviewStatus, remarks, revision: selected.revision }),
      );
      setSelected(null);
      toast.success(`Nomination updated to ${reviewStatus}.`);
      reload();
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  const exportUrl = `/api/admin/nominations/export?${queryString({ search: debounced, status })}`;
  return (
    <>
      <PageHeading
        eyebrow="JURY EVALUATION"
        title="Nomination inbox"
        description="Review creator portfolios, update nomination status, and export filtered records."
        action={
          <a href={exportUrl} className="button secondary" download="ocai-2026-nominations.csv">
            <Download size={16} /> Export CSV
          </a>
        }
      />
      <div className="data-toolbar">
        <div className="filter-tabs" aria-label="Filter nomination status">
          {['', 'Pending', 'Accepted', 'Rejected'].map((s) => (
            <button
              key={s}
              type="button"
              className={status === s ? 'selected' : ''}
              onClick={() => {
                setStatus(s);
                setPage(1);
              }}
            >
              {s || 'All statuses'}
            </button>
          ))}
        </div>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search name, handle, reference, email or award"
        />
      </div>
      <section className="panel">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : data?.items.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Nominee / Reference</th>
                    <th>Award category</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Review</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((n) => (
                    <tr key={n._id}>
                      <td>
                        <div className="user-cell">
                          <UserAvatar name={n.nomineeName} avatarUrl={n.photoUrl} size="sm" />
                          <div>
                            <strong>{n.nomineeName}</strong>
                            <small title={n.nominationId}>{n.nominationId.slice(0, 19)}…</small>
                          </div>
                        </div>
                      </td>
                      <td>{n.awardTitle}</td>
                      <td>{formatDate(n.createdAt)}</td>
                      <td>
                        <Status value={n.status} />
                      </td>
                      <td>
                        <button
                          className="table-button"
                          onClick={() => open(n)}
                          aria-label={`Review ${n.nomineeName}`}
                        >
                          <Eye size={16} /> Review
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination data={data.pagination} onPage={setPage} />
          </>
        ) : (
          <Empty title="No matching nominations">
            Try another filter, or check back after creators have submitted nominations.
          </Empty>
        )}
      </section>
      {selected && (
        <Modal
          title="Review nomination"
          onClose={() => {
            if (!saving) setSelected(null);
          }}
        >
          <NominationDetails item={selected} />
          <form onSubmit={save} className="review-form">
            <h3>Jury decision</h3>
            <div className="form-stack">
              <label>
                Nomination status
                <CustomSelect
                  ariaLabel="Nomination status"
                  value={reviewStatus}
                  onChange={setReviewStatus}
                  options={[
                    { value: 'Pending', label: 'Pending' },
                    { value: 'Accepted', label: 'Accepted' },
                    { value: 'Rejected', label: 'Rejected' },
                  ]}
                />
              </label>
              <label>
                Review remarks
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Add a thoughtful note for the nominee…"
                />
                <small>These remarks are visible to the submitting creator.</small>
              </label>
              <button className="button" disabled={saving}>
                {saving ? 'Saving…' : 'Save review'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

const blankAward = {
  title: '',
  description: '',
  eligibility: '',
  discipline: 'Digital',
  ageGroups: ['18-25', '26-40', '41+'],
  active: true,
};

export function AdminAwards() {
  const [search, setSearch] = useState(''),
    [page, setPage] = useState(1),
    [active, setActive] = useState(''),
    [editing, setEditing] = useState<Award | 'new' | null>(null),
    [form, setForm] = useState(blankAward),
    [saving, setSaving] = useState(false),
    debounced = useDebounce(search);
  const { data, error, loading, reload } = useResource<PageData<Award>>(
    `/admin/awards?${queryString({ page, search: debounced, active, limit: 10 })}`,
  );
  function open(award: Award | 'new') {
    setEditing(award);
    setForm(
      award === 'new'
        ? { ...blankAward, ageGroups: [...blankAward.ageGroups] }
        : {
            title: award.title,
            description: award.description,
            eligibility: award.eligibility,
            discipline: award.discipline,
            ageGroups: award.ageGroups,
            active: award.active,
          },
    );
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      await api(
        editing === 'new' ? '/admin/awards' : `/admin/awards/${editing._id}`,
        send(editing === 'new' ? 'POST' : 'PATCH', form),
      );
      setEditing(null);
      toast.success(editing === 'new' ? 'Award category created.' : 'Award category updated.');
      reload();
    } catch (e) {
      const msg =
        e instanceof RequestError && e.details
          ? e.details.map((d) => d.message).join(' ')
          : (e as Error).message;
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="CURATE THE COLLECTION"
        title="Award categories"
        description="Create, update, and activate official award categories for OCAI 2026."
        action={
          <button className="button" onClick={() => open('new')}>
            <Plus size={18} /> Create category
          </button>
        }
      />
      <div className="data-toolbar">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search award categories"
        />
        <CustomSelect
          compact
          ariaLabel="Filter category availability"
          value={active}
          onChange={(val) => {
            setActive(val);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All categories' },
            { value: 'true', label: 'Active' },
            { value: 'false', label: 'Inactive' },
          ]}
        />
      </div>
      <section className="panel">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : data?.items.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Award category</th>
                    <th>Discipline</th>
                    <th>Age groups</th>
                    <th>Availability</th>
                    <th>Manage</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a._id}>
                      <td>
                        <strong>{a.title}</strong>
                        <small className="truncate">{a.description}</small>
                      </td>
                      <td>{a.discipline}</td>
                      <td>{a.ageGroups.join(', ')}</td>
                      <td>
                        <Status value={a.active ? 'Active' : 'Inactive'} />
                      </td>
                      <td>
                        <button
                          className="table-button"
                          onClick={() => open(a)}
                          aria-label={`Edit ${a.title}`}
                        >
                          <Pencil size={15} /> Edit
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination data={data.pagination} onPage={setPage} />
          </>
        ) : (
          <Empty title="No categories found">Create a category or try a different search.</Empty>
        )}
      </section>
      {editing && (
        <Modal
          title={editing === 'new' ? 'Create award category' : 'Edit award category'}
          onClose={() => {
            if (!saving) setEditing(null);
          }}
        >
          <form onSubmit={save} className="form-stack">
            <label>
              Award title
              <input
                required
                minLength={4}
                maxLength={100}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </label>
            <label>
              Discipline
              <CustomSelect
                ariaLabel="Discipline"
                value={form.discipline}
                onChange={(val) => setForm({ ...form, discipline: val })}
                options={['Digital', 'Lifestyle', 'Arts', 'Impact', 'Junior'].map((s) => ({
                  value: s,
                  label: s,
                }))}
              />
            </label>
            <label>
              Description
              <textarea
                required
                minLength={20}
                maxLength={1000}
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </label>
            <label>
              Eligibility criteria
              <textarea
                required
                minLength={10}
                maxLength={1000}
                rows={3}
                value={form.eligibility}
                onChange={(e) => setForm({ ...form, eligibility: e.target.value })}
              />
            </label>
            <fieldset className="age-checkboxes">
              <legend>Eligible age groups (choose at least one)</legend>
              {['8-17', '18-25', '26-40', '41+'].map((age) => (
                <label className="checkbox-label" key={age}>
                  <input
                    type="checkbox"
                    checked={form.ageGroups.includes(age)}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        ageGroups: e.target.checked
                          ? [...form.ageGroups, age]
                          : form.ageGroups.filter((a) => a !== age),
                      })
                    }
                  />
                  {age}
                </label>
              ))}
            </fieldset>
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
              Active and open for nominations
            </label>
            <div className="info-note">
              <ShieldCheck size={18} />
              <span>
                Deactivating a category prevents new submissions while preserving existing records.
              </span>
            </div>
            <button className="button" disabled={saving || !form.ageGroups.length}>
              {saving ? 'Saving…' : editing === 'new' ? 'Create category' : 'Save category'}
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}

type ListedUser = User & { _id: string; createdAt: string };

export function AdminUsers() {
  const [search, setSearch] = useState(''),
    [page, setPage] = useState(1),
    [selected, setSelected] = useState<string | null>(null),
    debounced = useDebounce(search);
  const { data, error, loading, reload } = useResource<PageData<ListedUser>>(
    `/admin/users?${queryString({ page, search: debounced, limit: 10 })}`,
  );

  return (
    <>
      <PageHeading
        eyebrow="THE CREATIVE COMMUNITY"
        title="Registered creators"
        description="Inspect registered creator accounts, profiles, and their submitted nominations."
        action={
          <Link to="/admin/admins" className="button secondary">
            <UserCog size={17} /> Manage admins
          </Link>
        }
      />
      <div className="data-toolbar">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search creators by name, handle, or email"
        />
      </div>
      <section className="panel">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : data?.items.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Creator</th>
                    <th>Email address</th>
                    <th>2FA</th>
                    <th>Joined</th>
                    <th>Nominations</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((u) => (
                    <tr key={u._id}>
                      <td>
                        <div className="user-cell">
                          <UserAvatar name={u.name} avatarUrl={u.avatarUrl} size="sm" />
                          <div>
                            <strong>{u.name}</strong>
                            {u.creatorHandle && <small>@{u.creatorHandle.replace(/^@/, '')}</small>}
                          </div>
                        </div>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className={`twofa-mini-badge ${u.twoFactorEnabled ? 'on' : 'off'}`}>
                          {u.twoFactorEnabled ? 'Enabled' : 'Off'}
                        </span>
                      </td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td>{u.nominationCount} / 2</td>
                      <td>
                        <button
                          className="table-button"
                          onClick={() => setSelected(u._id)}
                          aria-label={`View ${u.name}`}
                        >
                          <Eye size={16} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination data={data.pagination} onPage={setPage} />
          </>
        ) : (
          <Empty title="No matching creators">Try another name or email address.</Empty>
        )}
      </section>
      {selected && (
        <Modal title="Creator profile" onClose={() => setSelected(null)}>
          <UserDetail id={selected} />
        </Modal>
      )}
    </>
  );
}

function UserDetail({ id }: { id: string }) {
  const { data, error, loading, reload } = useResource<{ user: User; nominations: Nomination[] }>(
    `/admin/users/${id}`,
  );
  return loading ? (
    <ProfileDetailSkeleton />
  ) : error ? (
    <ErrorBox message={error} retry={reload} />
  ) : data ? (
    <>
      <div className="profile-header">
        <UserAvatar name={data.user.name} avatarUrl={data.user.avatarUrl} size="lg" />
        <div>
          <h3>{data.user.name}</h3>
          <p>{data.user.email}</p>
          {(data.user.city || data.user.state) && (
            <small className="muted">
              {[data.user.city, data.user.state].filter(Boolean).join(', ')}
            </small>
          )}
        </div>
      </div>
      <h3>Associated nominations</h3>
      {data.nominations.length ? (
        data.nominations.map((n) => (
          <details key={n._id} className="user-nomination">
            <summary>
              {n.awardTitle} <Status value={n.status} />
            </summary>
            <NominationDetails item={n} />
          </details>
        ))
      ) : (
        <Empty title="No nominations yet">This creator has not submitted a nomination.</Empty>
      )}
    </>
  ) : null;
}

export function AdminAdmins() {
  const [search, setSearch] = useState(''),
    [page, setPage] = useState(1),
    [modalMode, setModalMode] = useState<'create' | AdminUserItem | null>(null),
    [deleting, setDeleting] = useState<AdminUserItem | null>(null),
    [form, setForm] = useState({ name: '', email: '', password: '' }),
    [busy, setBusy] = useState(false),
    debounced = useDebounce(search);

  const { data, error, loading, reload } = useResource<PageData<AdminUserItem>>(
    `/admin/admins?${queryString({ page, search: debounced, limit: 10 })}`,
  );

  function openCreate() {
    setForm({ name: '', email: '', password: '' });
    setModalMode('create');
  }

  function openEdit(admin: AdminUserItem) {
    setForm({ name: admin.name, email: admin.email, password: '' });
    setModalMode(admin);
  }

  async function saveAdmin(e: FormEvent) {
    e.preventDefault();
    if (!modalMode) return;
    setBusy(true);
    try {
      if (modalMode === 'create') {
        const res = await api<{ user: User }>('/admin/admins', send('POST', form));
        toast.success(`Administrator ${res.user.name} created.`);
      } else {
        const payload: Record<string, string> = {
          name: form.name,
          email: form.email,
          ...(form.password.trim() ? { password: form.password } : {}),
        };
        const res = await api<{ user: User }>(
          `/admin/admins/${modalMode._id}`,
          send('PATCH', payload),
        );
        toast.success(
          form.password.trim()
            ? `Updated ${res.user.name} and reset their password.`
            : `Updated ${res.user.name}.`,
        );
      }
      setModalMode(null);
      reload();
    } catch (err) {
      const msg =
        err instanceof RequestError && err.details
          ? err.details.map((d) => d.message).join(' ')
          : (err as Error).message;
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    setBusy(true);
    try {
      await api(`/admin/admins/${deleting._id}`, send('DELETE'));
      toast.success(`Administrator ${deleting.name} removed.`);
      setDeleting(null);
      reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="TEAM ADMINISTRATION"
        title="Manage administrators"
        description="Add team administrators, update profiles or reset passwords, and remove accounts. Your active account cannot be deleted."
        action={
          <button className="button" onClick={openCreate}>
            <Plus size={18} /> Add administrator
          </button>
        }
      />
      <div className="data-toolbar">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search administrators by name or email"
        />
      </div>
      <section className="panel">
        {loading ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : data?.items.length ? (
          <>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Administrator</th>
                    <th>Email address</th>
                    <th>2FA Security</th>
                    <th>Added</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((a) => (
                    <tr key={a._id}>
                      <td>
                        <div className="user-cell">
                          <UserAvatar name={a.name} avatarUrl={a.avatarUrl} size="sm" />
                          <div>
                            <strong>
                              {a.name} {a.isSelf && <span className="self-badge">You</span>}
                            </strong>
                          </div>
                        </div>
                      </td>
                      <td>{a.email}</td>
                      <td>
                        <span className={`twofa-mini-badge ${a.twoFactorEnabled ? 'on' : 'off'}`}>
                          {a.twoFactorEnabled ? (
                            <>
                              <ShieldCheck size={12} /> 2FA On
                            </>
                          ) : (
                            <>
                              <ShieldOff size={12} /> 2FA Off
                            </>
                          )}
                        </span>
                      </td>
                      <td>{a.createdAt ? formatDate(a.createdAt) : '—'}</td>
                      <td>
                        <div className="table-action-group">
                          <button
                            className="table-button"
                            onClick={() => openEdit(a)}
                            aria-label={`Edit ${a.name}`}
                          >
                            <Pencil size={14} /> Edit
                          </button>
                          {a.isSelf ? (
                            <span
                              className="self-lock-note"
                              title="You cannot delete your own active account"
                            >
                              Active session
                            </span>
                          ) : (
                            <button
                              className="table-button danger"
                              onClick={() => setDeleting(a)}
                              aria-label={`Delete ${a.name}`}
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination data={data.pagination} onPage={setPage} />
          </>
        ) : (
          <Empty title="No administrators found">Try another search query.</Empty>
        )}
      </section>

      {modalMode && (
        <Modal
          title={modalMode === 'create' ? 'Add administrator' : `Edit ${modalMode.name}`}
          onClose={() => {
            if (!busy) setModalMode(null);
          }}
        >
          <form onSubmit={saveAdmin} className="form-stack">
            <label>
              Full name
              <input
                required
                minLength={2}
                maxLength={80}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Administrator name"
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                required
                maxLength={254}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="admin@idiaone.com"
              />
            </label>
            <label>
              {modalMode === 'create' ? 'Password' : 'Reset password (optional)'}
              <input
                type="password"
                required={modalMode === 'create'}
                minLength={modalMode === 'create' || form.password ? 8 : undefined}
                maxLength={72}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder={
                  modalMode === 'create'
                    ? 'Minimum 8 characters'
                    : 'Leave blank to keep existing password'
                }
              />
              {modalMode !== 'create' && (
                <small>
                  Entering a new password immediately resets access and signs out their active
                  sessions.
                </small>
              )}
            </label>
            <button className="button" disabled={busy}>
              {busy ? 'Saving…' : modalMode === 'create' ? 'Create administrator' : 'Save changes'}
            </button>
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal
          title="Remove administrator"
          onClose={() => {
            if (!busy) setDeleting(null);
          }}
        >
          <div className="form-stack">
            <p>
              Are you sure you want to permanently remove <strong>{deleting.name}</strong> (
              <code>{deleting.email}</code>)? Their active sessions will be revoked immediately.
            </p>
            <div className="avatar-btn-group">
              <button
                type="button"
                className="button-danger"
                disabled={busy}
                onClick={confirmDelete}
              >
                <Trash2 size={15} /> {busy ? 'Removing…' : 'Delete administrator'}
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => setDeleting(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
