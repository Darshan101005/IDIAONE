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
  BarChart3,
  ArrowUpRight,
} from 'lucide-react';
import { api, queryString, send, RequestError } from './api';
import { useDebounce, useResource } from './hooks';
import {
  Empty,
  ErrorBox,
  Modal,
  NominationDetails,
  PageHeading,
  Pagination,
  SearchBox,
  Spinner,
  Status,
  formatDate,
} from './components';
import type { Award, Nomination, PageData, Stats, User } from './types';
export function AdminDashboard() {
  const { data, error, loading, reload } = useResource<Stats>('/admin/dashboard');
  if (loading) return <Spinner />;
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
        description="Your overview of the OCAI Awards nomination journey."
        action={
          <Link to="/admin/nominations" className="button">
            Review nominations
          </Link>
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
          <img src="/images/stage-02.webp" alt="" aria-hidden="true" className="spotlight-bg" />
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
                      <strong>{n.nomineeName}</strong>
                      <small>{n.nominationId.slice(0, 19)}…</small>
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
    [saveError, setSaveError] = useState(''),
    debounced = useDebounce(search);
  const { data, error, loading, reload } = useResource<PageData<Nomination>>(
    `/admin/nominations?${queryString({ page, search: debounced, status, limit: 10 })}`,
  );
  function open(n: Nomination) {
    setSelected(n);
    setReviewStatus(n.status);
    setRemarks(n.remarks);
    setSaveError('');
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    setSaveError('');
    try {
      await api(
        `/admin/nominations/${selected._id}/status`,
        send('PATCH', { status: reviewStatus, remarks, revision: selected.revision }),
      );
      setSelected(null);
      toast.success(`Nomination updated to ${reviewStatus}.`);
      reload();
    } catch (e) {
      const msg = (e as Error).message;
      setSaveError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="RECOGNISE THE IMPACT"
        title="Nomination inbox"
        description="Discover the stories, review the details, and give every creator a considered response."
      />
      <div className="data-toolbar">
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search name, reference, email or award"
        />
        <select
          aria-label="Filter nomination status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All statuses</option>
          {['Pending', 'Accepted', 'Rejected'].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <section className="panel">
        {loading ? (
          <Spinner />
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
                        <strong>{n.nomineeName}</strong>
                        <small title={n.nominationId}>{n.nominationId.slice(0, 19)}…</small>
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
            <h3>Administrator review</h3>
            {saveError && <ErrorBox message={saveError} />}
            <div className="form-stack">
              <label>
                Nomination status
                <select value={reviewStatus} onChange={(e) => setReviewStatus(e.target.value)}>
                  {['Pending', 'Accepted', 'Rejected'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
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
                <small>These remarks are visible to the submitting user.</small>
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
    [saveError, setSaveError] = useState(''),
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
    setSaveError('');
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setSaveError('');
    try {
      await api(
        editing === 'new' ? '/admin/awards' : `/admin/awards/${editing._id}`,
        send(editing === 'new' ? 'POST' : 'PATCH', form),
      );
      setEditing(null);
      toast.success(
        editing === 'new' ? 'Award category created.' : 'Award category updated.',
      );
      reload();
    } catch (e) {
      const msg =
        e instanceof RequestError && e.details
          ? e.details.map((d) => d.message).join(' ')
          : (e as Error).message;
      setSaveError(msg);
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
        description="Create meaningful opportunities for every kind of creative impact."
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
        <select
          aria-label="Filter category availability"
          value={active}
          onChange={(e) => {
            setActive(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All categories</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>
      <section className="panel">
        {loading ? (
          <Spinner />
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
            {saveError && <ErrorBox message={saveError} />}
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
              <select
                value={form.discipline}
                onChange={(e) => setForm({ ...form, discipline: e.target.value })}
              >
                {['Digital', 'Lifestyle', 'Arts', 'Impact', 'Junior'].map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </select>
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
              />{' '}
              Active and open for nominations
            </label>
            <div className="info-note">
              <ShieldCheck size={18} />
              <span>
                Deactivating a category prevents new submissions. Existing nominations are
                preserved.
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
    [addingAdmin, setAddingAdmin] = useState(false),
    [adminForm, setAdminForm] = useState({ name: '', email: '', password: '' }),
    [adminSaving, setAdminSaving] = useState(false),
    [adminError, setAdminError] = useState(''),
    debounced = useDebounce(search);
  const { data, error, loading, reload } = useResource<PageData<ListedUser>>(
    `/admin/users?${queryString({ page, search: debounced, limit: 10 })}`,
  );
  async function createAdmin(e: FormEvent) {
    e.preventDefault();
    setAdminSaving(true);
    setAdminError('');
    try {
      const res = await api<{ user: User }>('/admin/admins', send('POST', adminForm));
      setAddingAdmin(false);
      setAdminForm({ name: '', email: '', password: '' });
      toast.success(`Administrator ${res.user.name} (${res.user.email}) added.`);
    } catch (e) {
      const msg =
        e instanceof RequestError && e.details
          ? e.details.map((d) => d.message).join(' ')
          : (e as Error).message;
      setAdminError(msg);
      toast.error(msg);
    } finally {
      setAdminSaving(false);
    }
  }
  return (
    <>
      <PageHeading
        eyebrow="THE CREATIVE COMMUNITY"
        title="Registered users"
        description="Get to know your creators and the nominations behind each account."
        action={
          <button
            className="button"
            onClick={() => {
              setAdminError('');
              setAddingAdmin(true);
            }}
          >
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
          placeholder="Search users by name or email"
        />
      </div>
      <section className="panel">
        {loading ? (
          <Spinner />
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
                          <span className="avatar">{u.name.charAt(0)}</span>
                          <strong>{u.name}</strong>
                        </div>
                      </td>
                      <td>{u.email}</td>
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
          <Empty title="No matching users">Try another name or email address.</Empty>
        )}
      </section>
      {selected && (
        <Modal title="Creator profile" onClose={() => setSelected(null)}>
          <UserDetail id={selected} />
        </Modal>
      )}
      {addingAdmin && (
        <Modal
          title="Add administrator"
          onClose={() => {
            if (!adminSaving) setAddingAdmin(false);
          }}
        >
          <form onSubmit={createAdmin} className="form-stack">
            {adminError && <ErrorBox message={adminError} />}
            <label>
              Full name
              <input
                required
                minLength={2}
                maxLength={80}
                value={adminForm.name}
                onChange={(e) => setAdminForm({ ...adminForm, name: e.target.value })}
                placeholder="Administrator name"
              />
            </label>
            <label>
              Email address
              <input
                type="email"
                required
                maxLength={254}
                value={adminForm.email}
                onChange={(e) => setAdminForm({ ...adminForm, email: e.target.value })}
                placeholder="admin@idiaone.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                value={adminForm.password}
                onChange={(e) => setAdminForm({ ...adminForm, password: e.target.value })}
                placeholder="At least 8 characters"
              />
            </label>
            <div className="info-note">
              <ShieldCheck size={18} />
              <span>
                The new administrator will have full access to review nominations, manage award
                categories, and view registered creators.
              </span>
            </div>
            <button className="button" disabled={adminSaving}>
              {adminSaving ? 'Creating…' : 'Create administrator'}
            </button>
          </form>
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
    <Spinner />
  ) : error ? (
    <ErrorBox message={error} retry={reload} />
  ) : data ? (
    <>
      <div className="profile-header">
        <span className="avatar large">{data.user.name[0]}</span>
        <div>
          <h3>{data.user.name}</h3>
          <p>{data.user.email}</p>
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
