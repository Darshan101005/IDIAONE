import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowUpRight,
  BookmarkCheck,
  Check,
  ShieldCheck,
  ChevronRight,
  ChevronLeft,
  Plus,
  Eye,
  EyeOff,
  CheckCircle2,
  Clock3,
  Send,
  LockKeyhole,
  Info,
  Sparkles,
} from 'lucide-react';
import { useAuth } from './context';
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
import type { Award, Nomination, PageData, User } from './types';

const campaignSlides = [
  {
    id: 'ocai-2026',
    label: '01 · OCAI Awards 2026',
    image: '/images/campaign-02.webp',
    alt: 'OCAI Awards 2026 — A Universal Stage for Creators & Influencers',
  },
  {
    id: 'who-can-nominate',
    label: '02 · Who Can Nominate',
    image: '/images/campaign-03.webp',
    alt: 'Who Can Nominate — Creators, Influencers, Storytellers, Digital Talents',
  },
  {
    id: 'creaviral',
    label: '03 · CreaViral Contest',
    image: '/images/campaign-04.webp',
    alt: 'Create. Post. Go Viral. Win Big — CreaViral Contest at OCAI Awards',
  },
];

const honorPosters = [
  {
    title: 'Creativity',
    image: '/images/honor-01.webp',
    alt: 'Creativity — Originality of voice, visuals and concept',
  },
  {
    title: 'Influence',
    image: '/images/honor-02.webp',
    alt: 'Influence — Reach, recall and audience movement',
  },
  {
    title: 'Originality',
    image: '/images/honor-03.webp',
    alt: 'Originality — Unique perspective and authentic storytelling',
  },
  {
    title: 'Community Impact',
    image: '/images/honor-06.webp',
    alt: 'Community Impact — Positive change driven by your content',
  },
];

const disciplineCodes: Record<string, string> = {
  Digital: 'DIG',
  Lifestyle: 'LIF',
  Arts: 'ART',
  Impact: 'IMP',
  Junior: 'JNR',
};

export function AwardCard({ award }: { award: Award }) {
  const code = disciplineCodes[award.discipline] ?? 'OCA';
  return (
    <article className={`award-card category-${award.discipline.toLowerCase()}`}>
      <div className="award-card-accent" aria-hidden="true" />
      <div className="award-card-top">
        <span className="discipline-code">{code} · 2026</span>
        <span className="category-tag">{award.discipline}</span>
      </div>
      <h3>{award.title}</h3>
      <p>{award.description}</p>
      <div className="eligibility">
        <ShieldCheck size={15} />
        <span>
          {award.ageGroups.includes('8-17')
            ? 'Ages 8–17 · Guardian consent required'
            : 'Ages 18+ · Original creators'}
        </span>
      </div>
      <details>
        <summary>Eligibility criteria</summary>
        <p>{award.eligibility}</p>
      </details>
      <Link to={`/nominate/${award._id}`} className="card-cta">
        Nominate now <ArrowUpRight size={16} />
      </Link>
    </article>
  );
}

export function Home() {
  const { data, error, loading, reload } = useResource<PageData<Award>>('/awards?limit=3');
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % campaignSlides.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <span className="pill">
            <span /> ONE CREATORS ASIA IMPACT AWARDS · 2026
          </span>
          <h1>
            Your voice.
            <br />
            Your impact.
            <br />
            <em>Your moment.</em>
          </h1>
          <p>
            A universal stage for the creators, storytellers, and digital leaders shaping culture
            across Asia. Present your body of work to the OCAI 2026 Jury.
          </p>
          <div className="hero-actions">
            <Link className="button" to="/awards">
              Find your award <ArrowUpRight size={18} />
            </Link>
            <a className="button secondary" href="#how-it-works">
              How it works
            </a>
          </div>
          <div className="hero-meta-strip">
            <div>
              <strong>2026 Edition</strong>
              <span>Presented by IdiaOne Events</span>
            </div>
            <div>
              <strong>Up to 2 Categories</strong>
              <span>Per registered creator account</span>
            </div>
            <div>
              <strong>Jury Reviewed</strong>
              <span>Verified nominations &amp; status tracking</span>
            </div>
          </div>
        </div>

        <div className="hero-stage">
          <figure className="hero-main-poster">
            <img
              src="/images/nominate-poster.webp"
              alt="Official One Creators Asia Impact Awards 2026 Golden Trophy on Stage"
              decoding="async"
            />
            <figcaption className="hero-glass-caption">
              <span className="caption-kicker">OFFICIAL RECOGNITION</span>
              <strong>The OCAI 2026 Golden Trophy</strong>
              <span>Honouring original voices across Digital, Lifestyle, Arts, Impact &amp; Youth.</span>
            </figcaption>
          </figure>
          <figure className="hero-inset-poster">
            <img
              src="/images/about-02.webp"
              alt="OCAI Awards honourees celebrating on stage with trophies"
              decoding="async"
            />
          </figure>
        </div>
      </section>

      <section className="campaign-showcase section" aria-label="Official OCAI 2026 campaign posters">
        <div className="campaign-header">
          <div>
            <span className="eyebrow">OFFICIAL CAMPAIGN · 2026 EDITION</span>
            <h2>
              Recognising creativity. <em>Celebrating influence.</em>
            </h2>
          </div>
          <div className="campaign-tabs" role="tablist" aria-label="Campaign highlights">
            {campaignSlides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={activeSlide === idx}
                className={activeSlide === idx ? 'selected' : ''}
                onClick={() => setActiveSlide(idx)}
              >
                {slide.label}
              </button>
            ))}
          </div>
        </div>
        <div className="campaign-frame">
          <img
            src={campaignSlides[activeSlide].image}
            alt={campaignSlides[activeSlide].alt}
            className="campaign-poster-img"
            decoding="async"
          />
        </div>
      </section>

      <section className="principle-strip" aria-label="OCAI core standards">
        <div>
          <span className="principle-num">01</span>
          <span>Originality celebrated</span>
        </div>
        <div>
          <span className="principle-num">02</span>
          <span>Community at the heart</span>
        </div>
        <div>
          <span className="principle-num">03</span>
          <span>Curated jury evaluation</span>
        </div>
        <div>
          <span className="principle-num">04</span>
          <span>Impact beyond numbers</span>
        </div>
      </section>

      <section className="section honor-gallery-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">WHAT WE HONOUR</span>
            <h2>
              Four pillars of <em>creator excellence.</em>
            </h2>
            <p>Every nomination is evaluated on voice, authenticity, reach, and lasting community value.</p>
          </div>
          <Link className="button secondary" to="/awards">
            View open categories
          </Link>
        </div>
        <div className="honor-grid">
          {honorPosters.map((poster) => (
            <figure className="honor-poster-card" key={poster.title}>
              <img src={poster.image} alt={poster.alt} decoding="async" />
            </figure>
          ))}
        </div>
      </section>

      <section className="section categories-preview">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FIND YOUR SPOTLIGHT</span>
            <h2>
              Different voices. <em>One stage.</em>
            </h2>
            <p>Discover an official category crafted for your discipline.</p>
          </div>
          <Link className="button secondary" to="/awards">
            Explore all categories
          </Link>
        </div>
        {loading ? (
          <Spinner />
        ) : error ? (
          <ErrorBox message={error} retry={reload} />
        ) : (
          <div className="award-grid">
            {data?.items.map((a) => (
              <AwardCard key={a._id} award={a} />
            ))}
          </div>
        )}
      </section>

      <section className="how-section section" id="how-it-works">
        <div className="how-split">
          <div className="how-editorial-media">
            <figure className="how-poster-primary">
              <img
                src="/images/stage-02.webp"
                alt="OCAI Awards Stage — Honouring excellence across categories"
                decoding="async"
              />
            </figure>
            <figure className="how-poster-secondary">
              <img
                src="/images/about-01.webp"
                alt="Creators and industry leaders networking at the OCAI gala"
                decoding="async"
              />
            </figure>
          </div>
          <div className="how-content">
            <span className="eyebrow">YOUR JOURNEY TO RECOGNITION</span>
            <h2>
              Big impact.
              <br />
              <em>Simple beginning.</em>
            </h2>
            <p className="how-lead">
              A seamless three-step process to nominate yourself or a creator whose work deserves the
              Asia stage.
            </p>
            <div className="steps-editorial">
              {[
                {
                  num: '01',
                  title: 'Create your creator profile',
                  copy: 'Register in seconds and explore categories tailored to Digital, Lifestyle, Arts, Impact, and Young Creators.',
                },
                {
                  num: '02',
                  title: 'Submit up to two categories',
                  copy: 'Share your portfolio, story, and impact details. Youth nominees aged 8–17 include verified guardian consent.',
                },
                {
                  num: '03',
                  title: 'Track jury evaluation live',
                  copy: 'Receive a unique OCAI nomination reference ID and follow every review decision and remark in your workspace.',
                },
              ].map((step) => (
                <article key={step.num} className="step-row">
                  <span className="step-num">{step.num}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.copy}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="join-banner">
        <img
          src="/images/about-02.webp"
          alt=""
          aria-hidden="true"
          className="join-banner-bg"
        />
        <div className="join-banner-content">
          <span className="eyebrow">NOMINATIONS OPEN · 2026</span>
          <h2>
            You create the impact.
            <br />
            <em>We help it shine.</em>
          </h2>
        </div>
        <Link to="/register" className="button light">
          Start your nomination <ArrowUpRight size={18} />
        </Link>
      </section>
    </>
  );
}

export function AuthPage({ register = false }: { register?: boolean }) {
  const { user, setUser } = useAuth(),
    navigate = useNavigate(),
    [params] = useSearchParams(),
    [busy, setBusy] = useState(false),
    [show, setShow] = useState(false);
  const next = params.get('next');
  const safeNext = next?.startsWith('/') && !next.startsWith('//') ? next : '/my-nominations';
  useEffect(() => {
    if (user) navigate(user.role === 'admin' && !next ? '/admin' : safeNext, { replace: true });
  }, [user, navigate, next, safeNext]);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = new FormData(e.currentTarget);
    try {
      const data = await api<{ user: User }>(
        `/auth/${register ? 'register' : 'login'}`,
        send('POST', {
          ...(register ? { name: form.get('name') } : {}),
          email: form.get('email'),
          password: form.get('password'),
        }),
      );
      toast.success(
        register
          ? `Account created! Welcome, ${data.user.name}.`
          : `Welcome back, ${data.user.name}.`,
      );
      setUser(data.user);
    } catch (e) {
      const msg =
        e instanceof RequestError && e.details
          ? e.details.map((d) => d.message).join(' ')
          : (e as Error).message;
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }
  return (
    <section className="auth-layout">
      <div className="auth-story">
        <img
          src="/images/nominate-poster.webp"
          alt="OCAI Awards 2026 Golden Trophy on stage"
          className="auth-story-bg"
        />
        <div className="auth-story-inner">
          <span className="eyebrow">OCAI AWARDS 2026</span>
          <h1>
            Behind every
            <br />
            great impact,
            <br />
            <em>there’s a you.</em>
          </h1>
          <p>
            Your ideas. Your community. Your creative journey.
            <br />
            Give your work the recognition it deserves.
          </p>
          <span className="auth-caption">PRESENTED BY IDIAONE EVENTS · CHENNAI</span>
        </div>
      </div>
      <div className="auth-form-wrap">
        <span className="eyebrow">{register ? 'CREATOR REGISTRATION' : 'CREATOR SIGN IN'}</span>
        <h2>{register ? 'Your journey starts here.' : 'Good to see you again.'}</h2>
        <p>
          {register
            ? 'Create your account to submit and track your 2026 OCAI nominations.'
            : 'Sign in to access your nominations and jury updates.'}
        </p>
        <form onSubmit={submit} className="form-stack">
          {register && (
            <label>
              Full name
              <input
                name="name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                placeholder="Your full name"
              />
            </label>
          )}
          <label>
            Email address
            <input
              name="email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              placeholder="you@example.com"
            />
          </label>
          <label>
            Password
            <div className="password-input">
              <input
                aria-label="Password"
                name="password"
                type={show ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                minLength={register ? 8 : 1}
                maxLength={72}
                required
                placeholder={register ? 'At least 8 characters' : 'Enter your password'}
              />
              <button
                type="button"
                aria-label={show ? 'Hide password' : 'Show password'}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {register && <small>Minimum 8 characters.</small>}
          </label>
          <button className="button full" disabled={busy}>
            {busy ? 'Please wait…' : register ? 'Create my account' : 'Sign in'}
          </button>
        </form>
        <p className="auth-switch">
          {register ? 'Already part of the community?' : 'New to OCAI?'}{' '}
          <Link
            to={`${register ? '/login' : '/register'}${next ? `?next=${encodeURIComponent(safeNext)}` : ''}`}
          >
            {register ? 'Sign in' : 'Create an account'}
          </Link>
        </p>
        <div className="privacy-note">
          <LockKeyhole size={15} /> Protected with an encrypted, private session.
        </div>
      </div>
    </section>
  );
}

export function AwardsPage() {
  const [search, setSearch] = useState(''),
    [discipline, setDiscipline] = useState(''),
    [page, setPage] = useState(1),
    debounced = useDebounce(search);
  const { data, error, loading, reload } = useResource<PageData<Award>>(
    `/awards?${queryString({ page, limit: 6, search: debounced, discipline })}`,
  );
  return (
    <div className="page-container">
      <div className="catalog-poster-banner">
        <img
          src="/images/campaign-03.webp"
          alt="Who Can Nominate — OCAI Awards 2026"
          decoding="async"
        />
      </div>
      <PageHeading
        eyebrow="THE OCAI 2026 COLLECTION"
        title="Find where you belong."
        description="Your creativity is unique. Choose up to two distinct award categories that reflect your work."
      />
      <div className="catalog-toolbar">
        <div className="filter-tabs" aria-label="Filter award disciplines">
          {['', 'Digital', 'Lifestyle', 'Arts', 'Impact', 'Junior'].map((d) => (
            <button
              key={d}
              className={discipline === d ? 'selected' : ''}
              aria-pressed={discipline === d}
              onClick={() => {
                setDiscipline(d);
                setPage(1);
              }}
            >
              {d || 'All categories'}
            </button>
          ))}
        </div>
        <SearchBox
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search award categories"
        />
      </div>
      <div className="catalog-note">
        <Sparkles size={17} />
        <span>
          Two categories. One incredible journey. You can submit one nomination per distinct category.
        </span>
      </div>
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.items.length ? (
        <>
          <div className="award-grid">
            {data.items.map((a) => (
              <AwardCard key={a._id} award={a} />
            ))}
          </div>
          <Pagination data={data.pagination} onPage={setPage} />
        </>
      ) : (
        <Empty title="No matching categories">
          Try a different search or explore another discipline.
        </Empty>
      )}
    </div>
  );
}

type NomineeForm = {
  nominateFor: string;
  nomineeName: string;
  ageGroup: string;
  email: string;
  mobile: string;
  socialUrl: string;
  bio: string;
  guardianName: string;
  guardianRelationship: string;
  guardianEmail: string;
  guardianMobile: string;
  guardianConsent: boolean;
};

export function NominatePage() {
  const { awardId } = useParams(),
    { user, refresh } = useAuth();
  const { data, error, loading, reload } = useResource<{ award: Award }>(`/awards/${awardId}`);
  const [step, setStep] = useState(1),
    [form, setForm] = useState<NomineeForm>({
      nominateFor: 'self',
      nomineeName: user?.name ?? '',
      ageGroup: '18-25',
      email: user?.email ?? '',
      mobile: '',
      socialUrl: '',
      bio: '',
      guardianName: '',
      guardianRelationship: 'Parent',
      guardianEmail: '',
      guardianMobile: '',
      guardianConsent: false,
    }),
    [submitError, setSubmitError] = useState(''),
    [busy, setBusy] = useState(false),
    [created, setCreated] = useState<Nomination | null>(null);
  function update<K extends keyof NomineeForm>(key: K, value: NomineeForm[K]) {
    setForm((v) => ({ ...v, [key]: value }));
  }
  useEffect(() => {
    if (data?.award.ageGroups.length === 1) update('ageGroup', data.award.ageGroups[0]);
  }, [data]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step < 3) {
      setStep(step + 1);
      return;
    }
    setBusy(true);
    setSubmitError('');
    const {
      guardianName,
      guardianRelationship,
      guardianEmail,
      guardianMobile,
      guardianConsent,
      ...values
    } = form;
    try {
      const result = await api<{ nomination: Nomination }>(
        '/nominations',
        send('POST', {
          ...values,
          awardId,
          ...(form.ageGroup === '8-17'
            ? {
                guardian: {
                  name: guardianName,
                  relationship: guardianRelationship,
                  email: guardianEmail,
                  mobile: guardianMobile,
                  consent: guardianConsent,
                },
              }
            : {}),
        }),
      );
      setCreated(result.nomination);
      toast.success(`Nomination submitted! Reference: ${result.nomination.nominationId}`);
      await refresh().catch(() => {});
    } catch (e) {
      const msg =
        e instanceof RequestError && e.details
          ? e.details.map((d) => `${d.field}: ${d.message}`).join(' ')
          : (e as Error).message;
      setSubmitError(msg);
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Spinner />;
  if (error)
    return (
      <div className="page-container">
        <ErrorBox message={error} retry={reload} />
      </div>
    );
  if (!data) return null;
  if (created)
    return (
      <div className="success-page">
        <span className="success-mark">
          <CheckCircle2 size={44} />
        </span>
        <span className="eyebrow">YOUR STORY IS ON ITS WAY</span>
        <h1>
          One step closer
          <br />
          <em>to your moment.</em>
        </h1>
        <p>
          Your nomination for <strong>{created.awardTitle}</strong> has been submitted and is
          pending jury review.
        </p>
        <div className="receipt">
          <small>YOUR NOMINATION REFERENCE</small>
          <code>{created.nominationId}</code>
          <Status value="Pending" />
        </div>
        <Link className="button" to="/my-nominations">
          View my nominations
        </Link>
      </div>
    );
  const award = data.award;
  return (
    <div className="page-container nomination-page">
      <Link to="/awards" className="back-link">
        <ChevronLeft size={16} /> All award categories
      </Link>
      <PageHeading
        eyebrow="YOUR IMPACT, IN YOUR WORDS"
        title="Tell us your story."
        description="A few details to help the OCAI jury get to know the creator behind the work."
      />
      <div className="nomination-layout">
        <aside className="nomination-summary">
          <div className="summary-poster">
            <img
              src="/images/nominate-poster.webp"
              alt="OCAI Awards 2026 Trophy"
              decoding="async"
            />
          </div>
          <span className="eyebrow">YOUR SELECTED CATEGORY</span>
          <h2>{award.title}</h2>
          <p>{award.description}</p>
          <div className="summary-divider" />
          <h4>
            <ShieldCheck size={17} /> Eligibility
          </h4>
          <p>{award.eligibility}</p>
          <div className="quota">
            <span>{user?.nominationCount ?? 0} of 2 nominations used</span>
            <div className="quota-bar">
              <span style={{ width: `${(user?.nominationCount ?? 0) * 50}%` }} />
            </div>
            <small>One submission per distinct category.</small>
          </div>
        </aside>
        <div className="nomination-form-card">
          <div className="stepper">
            {['Nominee details', 'Creator story', 'Review & submit'].map((s, i) => (
              <div key={s} className={step >= i + 1 ? 'current' : ''}>
                <span>{step > i + 1 ? <Check size={16} /> : i + 1}</span>
                <strong>{s}</strong>
              </div>
            ))}
          </div>
          {submitError && <ErrorBox message={submitError} />}
          <form onSubmit={submit}>
            <fieldset disabled={busy}>
              <legend className="sr-only">
                {step === 1
                  ? 'Nominee details'
                  : step === 2
                    ? 'Creator story'
                    : 'Review and submit'}
              </legend>
              {step === 1 ? (
                <>
                  <h2>Who are we celebrating?</h2>
                  <p className="muted">Nominate yourself or someone whose work inspires you.</p>
                  <div className="nominee-toggle">
                    <button
                      type="button"
                      aria-pressed={form.nominateFor === 'self'}
                      className={form.nominateFor === 'self' ? 'selected' : ''}
                      onClick={() =>
                        setForm((v) => ({
                          ...v,
                          nominateFor: 'self',
                          nomineeName: user?.name ?? '',
                          email: user?.email ?? '',
                        }))
                      }
                    >
                      Myself
                    </button>
                    <button
                      type="button"
                      aria-pressed={form.nominateFor === 'someone'}
                      className={form.nominateFor === 'someone' ? 'selected' : ''}
                      onClick={() =>
                        setForm((v) => ({
                          ...v,
                          nominateFor: 'someone',
                          nomineeName: '',
                          email: '',
                        }))
                      }
                    >
                      Someone else
                    </button>
                  </div>
                  <div className="form-grid">
                    <label>
                      Nominee full name
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={form.nomineeName}
                        onChange={(e) => update('nomineeName', e.target.value)}
                        placeholder="Full name"
                      />
                    </label>
                    <label>
                      Age group
                      <select
                        value={form.ageGroup}
                        onChange={(e) => update('ageGroup', e.target.value)}
                      >
                        {['8-17', '18-25', '26-40', '41+'].map((v) => (
                          <option key={v} value={v} disabled={!award.ageGroups.includes(v)}>
                            {v} years
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Email address
                      <input
                        type="email"
                        required
                        maxLength={254}
                        value={form.email}
                        onChange={(e) => update('email', e.target.value)}
                        placeholder="creator@example.com"
                      />
                    </label>
                    <label>
                      Mobile number
                      <input
                        type="tel"
                        required
                        pattern="\+?[1-9][0-9]{7,14}"
                        maxLength={16}
                        value={form.mobile}
                        onChange={(e) => update('mobile', e.target.value)}
                        placeholder="+919876543210"
                      />
                    </label>
                  </div>
                  {form.ageGroup === '8-17' && (
                    <div className="guardian-form">
                      <h3>
                        <ShieldCheck size={19} /> A little extra care for young creators
                      </h3>
                      <p>
                        For nominees aged 8–17, a parent or legal guardian must provide their
                        details and consent.
                      </p>
                      <div className="form-grid">
                        <label>
                          Guardian full name
                          <input
                            required
                            minLength={2}
                            maxLength={100}
                            value={form.guardianName}
                            onChange={(e) => update('guardianName', e.target.value)}
                          />
                        </label>
                        <label>
                          Relationship
                          <select
                            value={form.guardianRelationship}
                            onChange={(e) => update('guardianRelationship', e.target.value)}
                          >
                            <option>Parent</option>
                            <option>Legal guardian</option>
                          </select>
                        </label>
                        <label>
                          Guardian email
                          <input
                            type="email"
                            required
                            maxLength={254}
                            value={form.guardianEmail}
                            onChange={(e) => update('guardianEmail', e.target.value)}
                          />
                        </label>
                        <label>
                          Guardian mobile
                          <input
                            type="tel"
                            required
                            pattern="\+?[1-9][0-9]{7,14}"
                            maxLength={16}
                            value={form.guardianMobile}
                            onChange={(e) => update('guardianMobile', e.target.value)}
                          />
                        </label>
                      </div>
                      <label className="checkbox-label">
                        <input
                          type="checkbox"
                          required
                          checked={form.guardianConsent}
                          onChange={(e) => update('guardianConsent', e.target.checked)}
                        />{' '}
                        I confirm the parent or legal guardian consents to this nomination.
                      </label>
                    </div>
                  )}
                </>
              ) : step === 2 ? (
                <>
                  <h2>Let your work do the talking.</h2>
                  <p className="muted">
                    Share a public profile and a short introduction to your creative journey.
                  </p>
                  <div className="form-stack">
                    <label>
                      Social media or portfolio URL
                      <input
                        type="url"
                        required
                        maxLength={500}
                        pattern="https?://.*"
                        value={form.socialUrl}
                        onChange={(e) => update('socialUrl', e.target.value)}
                        placeholder="https://instagram.com/yourprofile"
                      />
                      <small>Use a public HTTP or HTTPS link that reviewers can visit.</small>
                    </label>
                    <label>
                      Introduction / short biography
                      <textarea
                        required
                        minLength={30}
                        maxLength={2000}
                        rows={7}
                        value={form.bio}
                        onChange={(e) => update('bio', e.target.value)}
                        placeholder="What do you create? Who do you inspire? Tell us about your work and the impact it has made."
                      />
                      <small className="character-count">
                        {form.bio.length} / 2,000 characters · minimum 30
                      </small>
                    </label>
                  </div>
                </>
              ) : (
                <>
                  <h2>Ready for your moment?</h2>
                  <p className="muted">
                    Take a final look. Your submission will be sent for review.
                  </p>
                  <div className="review-summary">
                    <h3>{form.nomineeName}</h3>
                    <p>{award.title}</p>
                    <dl>
                      <div>
                        <dt>Age group</dt>
                        <dd>{form.ageGroup}</dd>
                      </div>
                      <div>
                        <dt>Email</dt>
                        <dd>{form.email}</dd>
                      </div>
                      <div>
                        <dt>Mobile</dt>
                        <dd>{form.mobile}</dd>
                      </div>
                      <div>
                        <dt>Profile</dt>
                        <dd>{form.socialUrl}</dd>
                      </div>
                    </dl>
                    <h4>Creator introduction</h4>
                    <p className="preserve">{form.bio}</p>
                    {form.ageGroup === '8-17' && (
                      <p>
                        <ShieldCheck size={16} /> Guardian: {form.guardianName} · Consent confirmed
                      </p>
                    )}
                  </div>
                  <div className="info-note">
                    <Info size={18} />
                    <span>
                      This uses one of your two category nominations. Duplicate submissions in the
                      same category are not allowed.
                    </span>
                  </div>
                </>
              )}
              <div className="form-actions">
                {step > 1 ? (
                  <button
                    type="button"
                    className="button secondary"
                    onClick={() => setStep(step - 1)}
                  >
                    <ChevronLeft size={17} /> Back
                  </button>
                ) : (
                  <span>Step {step} of 3</span>
                )}
                <button className="button" disabled={busy || (user?.nominationCount ?? 0) >= 2}>
                  {busy ? 'Submitting…' : step === 3 ? 'Submit nomination' : 'Continue'}
                  {step === 3 ? <Send size={16} /> : <ChevronRight size={16} />}
                </button>
              </div>
              {(user?.nominationCount ?? 0) >= 2 && (
                <ErrorBox message="You have used both nominations. View their status in My nominations." />
              )}
            </fieldset>
          </form>
        </div>
      </div>
    </div>
  );
}

export function MyNominations() {
  const { user } = useAuth(),
    [page, setPage] = useState(1),
    [status, setStatus] = useState(''),
    [selected, setSelected] = useState<Nomination | null>(null);
  const { data, error, loading, reload } = useResource<PageData<Nomination>>(
    `/nominations/me?${queryString({ page, status })}`,
  );
  return (
    <div className="page-container">
      <PageHeading
        eyebrow="YOUR CREATOR WORKSPACE"
        title={`Your journey, ${user?.name.split(' ')[0]}.`}
        description="Every story matters. Follow yours from nomination to recognition."
        action={
          <Link className="button" to="/awards">
            <Plus size={18} /> Explore awards
          </Link>
        }
      />
      <div className="personal-banner">
        <div>
          <span className="banner-icon">
            <BookmarkCheck size={26} />
          </span>
          <div>
            <h3>{user?.nominationCount ?? 0} of 2 nominations submitted</h3>
            <p>
              {(user?.nominationCount ?? 0) < 2
                ? 'There’s room for another part of your story.'
                : 'Your stories are in. Keep an eye here for jury updates.'}
            </p>
          </div>
        </div>
        <div className="nomination-slots">
          {[1, 2].map((n) => (
            <span key={n} className={(user?.nominationCount ?? 0) >= n ? 'filled' : ''}>
              {(user?.nominationCount ?? 0) >= n ? <Check size={19} /> : <Plus size={19} />}
            </span>
          ))}
        </div>
      </div>
      <div className="list-heading">
        <h2>My nominations</h2>
        <select
          aria-label="Filter nominations by status"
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
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.items.length ? (
        <div className="my-nominations">
          {data.items.map((n, index) => (
            <article className="nomination-card" key={n._id}>
              <div className="nomination-card-head">
                <span className="discipline-code">ENTRY 0{index + 1}</span>
                <Status value={n.status} />
              </div>
              <h3>{n.awardTitle}</h3>
              <p>
                {n.nomineeName}{' '}
                <span>· {n.nominateFor === 'self' ? 'Self nomination' : 'Nominated by you'}</span>
              </p>
              <code>{n.nominationId}</code>
              <div className="nomination-card-bottom">
                <span>
                  <Clock3 size={15} /> {formatDate(n.createdAt)}
                </span>
                <button className="text-button" onClick={() => setSelected(n)}>
                  View details <ChevronRight size={16} />
                </button>
              </div>
            </article>
          ))}
          <Pagination data={data.pagination} onPage={setPage} />
        </div>
      ) : (
        <Empty title={status ? 'No nominations with this status' : 'Your next chapter starts here'}>
          {status ? (
            'Try another status filter.'
          ) : (
            <>
              Explore the award categories and submit your first nomination.
              <br />
              <Link to="/awards" className="button">
                Find your category
              </Link>
            </>
          )}
        </Empty>
      )}
      {selected && (
        <Modal title="Your nomination" onClose={() => setSelected(null)}>
          <NominationDetails item={selected} />
        </Modal>
      )}
    </div>
  );
}
