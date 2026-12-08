import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ArrowUpRight,
  BookmarkCheck,
  Camera,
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
  Trash2,
  Printer,
  KeyRound,
} from 'lucide-react';
import { ASSETS } from './assets';
import { useAuth } from './context';
import { api, queryString, send, uploadFile, RequestError } from './api';
import { useDebounce, useResource } from './hooks';
import {
  AwardGridSkeleton,
  CustomSelect,
  Empty,
  ErrorBox,
  Modal,
  NominatePageSkeleton,
  NominationDetails,
  NominationsGridSkeleton,
  NominationTimeline,
  PageHeading,
  Pagination,
  SearchBox,
  Status,
  formatDate,
} from './components';
import type { Award, Nomination, PageData, User } from './types';

const campaignSlides = [
  {
    id: 'ocai-2026',
    label: '01 · OCAI Awards 2026',
    image: ASSETS['campaign-02'],
    alt: 'OCAI Awards 2026 — A Universal Stage for Creators & Influencers',
  },
  {
    id: 'who-can-nominate',
    label: '02 · Who Can Nominate',
    image: ASSETS['campaign-03'],
    alt: 'Who Can Nominate — Creators, Influencers, Storytellers, Digital Talents',
  },
  {
    id: 'creaviral',
    label: '03 · CreaViral Contest',
    image: ASSETS['campaign-04'],
    alt: 'Create. Post. Go Viral. Win Big — CreaViral Contest at OCAI Awards',
  },
];

const honorPosters = [
  {
    title: 'Creativity',
    image: ASSETS['honor-01'],
    alt: 'Creativity — Originality of voice, visuals and concept',
  },
  {
    title: 'Influence',
    image: ASSETS['honor-02'],
    alt: 'Influence — Reach, recall and audience movement',
  },
  {
    title: 'Originality',
    image: ASSETS['honor-03'],
    alt: 'Originality — Unique perspective and authentic storytelling',
  },
  {
    title: 'Community Impact',
    image: ASSETS['honor-06'],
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

const INDIAN_STATES = [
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

const PLATFORMS = [
  'Instagram',
  'YouTube',
  'X (Twitter)',
  'LinkedIn',
  'Facebook',
  'Blog / Website',
  'Other',
];

export function AwardCard({ award }: { award: Award }) {
  const { user } = useAuth();
  const code = disciplineCodes[award.discipline] ?? 'OCA';
  const isAdmin = user?.role === 'admin';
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
      {isAdmin ? (
        <Link to="/admin/awards" className="card-cta">
          Manage category <ArrowUpRight size={16} />
        </Link>
      ) : (
        <Link to={`/nominate/${award._id}`} className="card-cta">
          Nominate now <ArrowUpRight size={16} />
        </Link>
      )}
    </article>
  );
}

export function Home() {
  const { user } = useAuth();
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
            <Link className="button" to={user?.role === 'admin' ? '/admin' : '/awards'}>
              {user?.role === 'admin' ? 'Open admin console' : 'Find your award'}{' '}
              <ArrowUpRight size={18} />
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
              src={ASSETS['nominate-poster']}
              alt="Official One Creators Asia Impact Awards 2026 Golden Trophy on Stage"
              decoding="async"
            />
            <figcaption className="hero-glass-caption">
              <span className="caption-kicker">OFFICIAL RECOGNITION</span>
              <strong>The OCAI 2026 Golden Trophy</strong>
              <span>
                Honouring original voices across Digital, Lifestyle, Arts, Impact &amp; Youth.
              </span>
            </figcaption>
          </figure>
          <figure className="hero-inset-poster">
            <img
              src={ASSETS['about-02']}
              alt="OCAI Awards honourees celebrating on stage with trophies"
              decoding="async"
            />
          </figure>
        </div>
      </section>

      <section
        className="campaign-showcase section"
        aria-label="Official OCAI 2026 campaign posters"
      >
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
            <p>
              Every nomination is evaluated on voice, authenticity, reach, and lasting community
              value.
            </p>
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
          <AwardGridSkeleton count={3} />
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
                src={ASSETS['stage-02']}
                alt="OCAI Awards Stage — Honouring excellence across categories"
                decoding="async"
              />
            </figure>
            <figure className="how-poster-secondary">
              <img
                src={ASSETS['about-01']}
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
              A seamless process to nominate yourself or a creator whose work deserves the Asia
              stage.
            </p>
            <div className="steps-editorial">
              {[
                {
                  num: '01',
                  title: 'Create your creator profile',
                  copy: 'Register in seconds, add your avatar and links, and explore categories across Digital, Lifestyle, Arts, Impact, and Youth.',
                },
                {
                  num: '02',
                  title: 'Submit up to two categories',
                  copy: 'Upload your nominee portrait, share your social reach, and tell your story. Ages 8–17 include verified guardian consent.',
                },
                {
                  num: '03',
                  title: 'Track jury evaluation live',
                  copy: 'Receive an official printable OCAI nomination pass and follow every jury decision and remark in real time.',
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
        <img src={ASSETS['about-02']} alt="" aria-hidden="true" className="join-banner-bg" />
        <div className="join-banner-content">
          <span className="eyebrow">NOMINATIONS OPEN · 2026</span>
          <h2>
            You create the impact.
            <br />
            <em>We help it shine.</em>
          </h2>
        </div>
        <Link to={user?.role === 'admin' ? '/admin' : '/register'} className="button light">
          {user?.role === 'admin' ? 'Go to admin console' : 'Start your nomination'}{' '}
          <ArrowUpRight size={18} />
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
    [show, setShow] = useState(false),
    [twoFaChallenge, setTwoFaChallenge] = useState<{ token: string; email: string } | null>(null),
    [twoFaCode, setTwoFaCode] = useState('');

  const next = params.get('next');
  const safeNext = next?.startsWith('/') && !next.startsWith('//') ? next : null;

  useEffect(() => {
    setTwoFaChallenge(null);
    setTwoFaCode('');
  }, [register]);

  useEffect(() => {
    if (!user) return;
    if (user.role === 'admin') {
      const target = safeNext && safeNext.startsWith('/admin') ? safeNext : '/admin';
      navigate(target, { replace: true });
    } else {
      navigate(safeNext && !safeNext.startsWith('/admin') ? safeNext : '/my-nominations', {
        replace: true,
      });
    }
  }, [user, navigate, safeNext]);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    const form = new FormData(e.currentTarget);
    try {
      const data = await api<{
        user?: User;
        requiresTwoFactor?: boolean;
        challengeToken?: string;
        email?: string;
      }>(
        `/auth/${register ? 'register' : 'login'}`,
        send('POST', {
          ...(register ? { name: form.get('name') } : {}),
          email: form.get('email'),
          password: form.get('password'),
        }),
      );
      if (data.requiresTwoFactor && data.challengeToken) {
        setTwoFaChallenge({ token: data.challengeToken, email: data.email ?? '' });
        toast.success('Enter the 6-digit code from your authenticator app.');
        return;
      }
      if (data.user) {
        toast.success(
          register
            ? `Account created! Welcome, ${data.user.name}.`
            : `Welcome back, ${data.user.name}.`,
        );
        setUser(data.user);
      }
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

  async function submitTwoFactor(e: FormEvent) {
    e.preventDefault();
    if (!twoFaChallenge) return;
    setBusy(true);
    try {
      const data = await api<{ user: User; usedRecoveryCode?: boolean }>(
        '/auth/login/2fa',
        send('POST', { challengeToken: twoFaChallenge.token, code: twoFaCode }),
      );
      toast.success(
        data.usedRecoveryCode
          ? `Signed in using a recovery code. Welcome, ${data.user.name}.`
          : `Verified! Welcome back, ${data.user.name}.`,
      );
      setUser(data.user);
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="auth-layout">
      <div className="auth-story">
        <img
          src={ASSETS['nominate-poster']}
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
        {twoFaChallenge ? (
          <>
            <span className="eyebrow">TWO-FACTOR VERIFICATION</span>
            <h2>Verify your identity.</h2>
            <p>
              Enter the 6-digit code from your authenticator app for{' '}
              <strong>{twoFaChallenge.email}</strong>, or use a recovery backup code.
            </p>
            <form onSubmit={submitTwoFactor} className="form-stack">
              <label>
                Authenticator or recovery code
                <input
                  autoFocus
                  required
                  minLength={6}
                  maxLength={16}
                  className="otp-input"
                  placeholder="000000"
                  value={twoFaCode}
                  onChange={(e) => setTwoFaCode(e.target.value)}
                />
                <small>6-digit TOTP code or 8-character backup code (XXXX-XXXX).</small>
              </label>
              <button className="button full" disabled={busy}>
                <KeyRound size={16} /> {busy ? 'Verifying…' : 'Verify & sign in'}
              </button>
            </form>
            <p className="auth-switch">
              <button
                type="button"
                className="text-button"
                onClick={() => {
                  setTwoFaChallenge(null);
                  setTwoFaCode('');
                }}
              >
                <ChevronLeft size={15} /> Back to sign in
              </button>
            </p>
          </>
        ) : (
          <>
            <span className="eyebrow">{register ? 'CREATOR REGISTRATION' : 'ACCOUNT SIGN IN'}</span>
            <h2>{register ? 'Your journey starts here.' : 'Good to see you again.'}</h2>
            <p>
              {register
                ? 'Create your account to submit and track your 2026 OCAI nominations.'
                : 'Sign in with your email and password to continue.'}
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
                to={`${register ? '/login' : '/register'}${safeNext ? `?next=${encodeURIComponent(safeNext)}` : ''}`}
              >
                {register ? 'Sign in' : 'Create an account'}
              </Link>
            </p>
            <div className="privacy-note">
              <LockKeyhole size={15} /> Secured with encrypted sessions and optional 2FA.
            </div>
          </>
        )}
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
          src={ASSETS['campaign-03']}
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
          Two categories. One incredible journey. You can submit one nomination per distinct
          category.
        </span>
      </div>
      {loading ? (
        <AwardGridSkeleton count={6} />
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
  creatorHandle: string;
  gender: string;
  ageGroup: string;
  email: string;
  mobile: string;
  whatsappAvailable: boolean;
  alternateMobile: string;
  state: string;
  city: string;
  primaryPlatform: string;
  socialUrl: string;
  instagram: string;
  youtube: string;
  linkedin: string;
  portfolio: string;
  photoUrl: string;
  photoPublicId: string;
  introVideoUrl: string;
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
  const photoRef = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState(1),
    [uploadingPhoto, setUploadingPhoto] = useState(false),
    [form, setForm] = useState<NomineeForm>({
      nominateFor: 'self',
      nomineeName: user?.name ?? '',
      creatorHandle: user?.creatorHandle ?? '',
      gender: '',
      ageGroup: '18-25',
      email: user?.email ?? '',
      mobile: user?.phone ?? '',
      whatsappAvailable: true,
      alternateMobile: '',
      state: user?.state ?? '',
      city: user?.city ?? '',
      primaryPlatform: 'Instagram',
      socialUrl: user?.socialUrl ?? '',
      instagram: '',
      youtube: '',
      linkedin: '',
      portfolio: '',
      photoUrl: user?.avatarUrl ?? '',
      photoPublicId: '',
      introVideoUrl: '',
      bio: user?.bio ?? '',
      guardianName: '',
      guardianRelationship: 'Parent',
      guardianEmail: '',
      guardianMobile: '',
      guardianConsent: false,
    }),
    [busy, setBusy] = useState(false),
    [created, setCreated] = useState<Nomination | null>(null);

  function update<K extends keyof NomineeForm>(key: K, value: NomineeForm[K]) {
    setForm((v) => ({ ...v, [key]: value }));
  }

  useEffect(() => {
    if (data?.award.ageGroups.length === 1) update('ageGroup', data.award.ageGroups[0]);
  }, [data]);

  async function handlePhotoUpload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast.error('Please upload an image under 5 MB.');
      return;
    }
    setUploadingPhoto(true);
    try {
      const res = await uploadFile<{ url: string; publicId: string }>(
        '/nominations/upload-photo',
        file,
      );
      setForm((v) => ({ ...v, photoUrl: res.url, photoPublicId: res.publicId }));
      toast.success('Nominee photo uploaded.');
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploadingPhoto(false);
      if (photoRef.current) photoRef.current.value = '';
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (step < 4) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setBusy(true);
    const additionalLinks = {
      ...(form.instagram ? { instagram: form.instagram } : {}),
      ...(form.youtube ? { youtube: form.youtube } : {}),
      ...(form.linkedin ? { linkedin: form.linkedin } : {}),
      ...(form.portfolio ? { portfolio: form.portfolio } : {}),
    };
    try {
      const result = await api<{ nomination: Nomination }>(
        '/nominations',
        send('POST', {
          awardId,
          nominateFor: form.nominateFor,
          nomineeName: form.nomineeName,
          creatorHandle: form.creatorHandle,
          gender: form.gender,
          ageGroup: form.ageGroup,
          email: form.email,
          mobile: form.mobile,
          whatsappAvailable: form.whatsappAvailable,
          alternateMobile: form.alternateMobile,
          state: form.state,
          city: form.city,
          primaryPlatform: form.primaryPlatform,
          socialUrl: form.socialUrl,
          ...(Object.keys(additionalLinks).length ? { additionalLinks } : {}),
          photoUrl: form.photoUrl,
          photoPublicId: form.photoPublicId,
          introVideoUrl: form.introVideoUrl,
          bio: form.bio,
          ...(form.ageGroup === '8-17'
            ? {
                guardian: {
                  name: form.guardianName,
                  relationship: form.guardianRelationship,
                  email: form.guardianEmail,
                  mobile: form.guardianMobile,
                  consent: form.guardianConsent,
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
      toast.error(msg);
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <NominatePageSkeleton />;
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
        <span className="eyebrow">OFFICIAL NOMINATION CONFIRMED</span>
        <h1>
          One step closer
          <br />
          <em>to your moment.</em>
        </h1>
        <p>
          Your nomination for <strong>{created.awardTitle}</strong> has been received and queued for
          jury evaluation.
        </p>
        <div className="receipt">
          {created.photoUrl && (
            <img src={created.photoUrl} alt={created.nomineeName} className="receipt-photo" />
          )}
          <small>YOUR NOMINATION REFERENCE</small>
          <code>{created.nominationId}</code>
          <p className="receipt-meta">
            {created.nomineeName} · {created.awardTitle}
          </p>
          <Status value="Pending" />
        </div>
        <div className="success-actions">
          <Link className="button" to="/my-nominations">
            View my nominations
          </Link>
          <button type="button" className="button secondary" onClick={() => window.print()}>
            <Printer size={16} /> Print official pass
          </button>
        </div>
      </div>
    );

  const award = data.award;
  const steps = ['Basic info', 'Reach & media', 'Creator story', 'Confirm'];

  return (
    <div className="page-container nomination-page">
      <Link to="/awards" className="back-link">
        <ChevronLeft size={16} /> All award categories
      </Link>
      <PageHeading
        eyebrow="NOMINATE FOR OCAI 2026"
        title="Tell us your story."
        description="Complete the guided nomination form — we celebrate creators who move audiences."
      />
      <div className="nomination-layout">
        <aside className="nomination-summary">
          <div className="summary-poster">
            <img src={ASSETS['nominate-poster']} alt="OCAI Awards 2026 Trophy" decoding="async" />
          </div>
          <span className="eyebrow">SELECTED CATEGORY</span>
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
          <div className="stepper stepper-4">
            {steps.map((s, i) => (
              <div key={s} className={step >= i + 1 ? 'current' : ''}>
                <span>{step > i + 1 ? <Check size={15} /> : i + 1}</span>
                <strong>{s}</strong>
              </div>
            ))}
          </div>

          <form onSubmit={submit}>
            <fieldset disabled={busy}>
              <legend className="sr-only">{steps[step - 1]}</legend>

              {step === 1 && (
                <>
                  <h2>Who are we celebrating?</h2>
                  <p className="muted">Nominate yourself or a creator whose impact inspires you.</p>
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
                          creatorHandle: user?.creatorHandle ?? '',
                          email: user?.email ?? '',
                          mobile: user?.phone ?? v.mobile,
                          state: user?.state ?? v.state,
                          city: user?.city ?? v.city,
                          photoUrl: user?.avatarUrl ?? v.photoUrl,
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
                          creatorHandle: '',
                          email: '',
                          photoUrl: '',
                          photoPublicId: '',
                        }))
                      }
                    >
                      Someone else
                    </button>
                  </div>

                  <div className="form-grid">
                    <label>
                      Nominee full name *
                      <input
                        required
                        minLength={2}
                        maxLength={100}
                        value={form.nomineeName}
                        onChange={(e) => update('nomineeName', e.target.value)}
                        placeholder="Full legal or stage name"
                      />
                    </label>
                    <label>
                      Creator / profile handle
                      <input
                        maxLength={80}
                        value={form.creatorHandle}
                        onChange={(e) => update('creatorHandle', e.target.value)}
                        placeholder="@creatorhandle"
                      />
                    </label>
                    <label>
                      Gender
                      <CustomSelect
                        ariaLabel="Gender"
                        value={form.gender}
                        onChange={(val) => update('gender', val)}
                        options={[
                          { value: '', label: 'Select an option' },
                          { value: 'Male', label: 'Male' },
                          { value: 'Female', label: 'Female' },
                          { value: 'Other', label: 'Other' },
                          { value: 'Prefer not to say', label: 'Prefer not to say' },
                        ]}
                      />
                    </label>
                    <label>
                      Age group *
                      <CustomSelect
                        ariaLabel="Age group"
                        value={form.ageGroup}
                        onChange={(val) => update('ageGroup', val)}
                        options={['8-17', '18-25', '26-40', '41+'].map((v) => ({
                          value: v,
                          label: `${v} years`,
                          disabled: !award.ageGroups.includes(v),
                        }))}
                      />
                    </label>
                    <label>
                      Email address *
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
                      Mobile number *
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
                    <label>
                      Alternative contact number
                      <input
                        type="tel"
                        pattern="(\+?[1-9][0-9]{7,14})?"
                        maxLength={16}
                        value={form.alternateMobile}
                        onChange={(e) => update('alternateMobile', e.target.value)}
                        placeholder="Optional backup number"
                      />
                    </label>
                    <label>
                      State / Region
                      <CustomSelect
                        ariaLabel="State or region"
                        value={form.state}
                        onChange={(val) => update('state', val)}
                        options={[
                          { value: '', label: 'Select state' },
                          ...INDIAN_STATES.map((s) => ({ value: s, label: s })),
                        ]}
                      />
                    </label>
                    <label>
                      City
                      <input
                        maxLength={80}
                        value={form.city}
                        onChange={(e) => update('city', e.target.value)}
                        placeholder="e.g. Chennai"
                      />
                    </label>
                    <label className="checkbox-label whatsapp-toggle">
                      <input
                        type="checkbox"
                        checked={form.whatsappAvailable}
                        onChange={(e) => update('whatsappAvailable', e.target.checked)}
                      />
                      Primary mobile is available on WhatsApp
                    </label>
                  </div>

                  {form.ageGroup === '8-17' && (
                    <div className="guardian-form">
                      <h3>
                        <ShieldCheck size={19} /> Parent / Legal Guardian Consent (Ages 8–17)
                      </h3>
                      <p>
                        For young creators aged 8–17, a parent or legal guardian must provide their
                        details and explicit consent.
                      </p>
                      <div className="form-grid">
                        <label>
                          Guardian full name *
                          <input
                            required
                            minLength={2}
                            maxLength={100}
                            value={form.guardianName}
                            onChange={(e) => update('guardianName', e.target.value)}
                          />
                        </label>
                        <label>
                          Relationship *
                          <CustomSelect
                            ariaLabel="Guardian relationship"
                            value={form.guardianRelationship}
                            onChange={(val) => update('guardianRelationship', val)}
                            options={[
                              { value: 'Parent', label: 'Parent' },
                              { value: 'Legal guardian', label: 'Legal guardian' },
                            ]}
                          />
                        </label>
                        <label>
                          Guardian email *
                          <input
                            type="email"
                            required
                            maxLength={254}
                            value={form.guardianEmail}
                            onChange={(e) => update('guardianEmail', e.target.value)}
                          />
                        </label>
                        <label>
                          Guardian mobile *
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
                        />
                        I confirm the parent or legal guardian consents to this nomination.
                      </label>
                    </div>
                  )}
                </>
              )}

              {step === 2 && (
                <>
                  <h2>Social presence &amp; media.</h2>
                  <p className="muted">
                    Share your primary platform, optional portrait photo, and showcase links for the
                    jury.
                  </p>
                  <div className="form-stack">
                    <div className="photo-upload-box">
                      <div className="photo-upload-preview">
                        {form.photoUrl ? (
                          <img src={form.photoUrl} alt="Nominee portrait preview" />
                        ) : (
                          <Camera size={28} />
                        )}
                      </div>
                      <div className="photo-upload-info">
                        <strong>Nominee portrait photo</strong>
                        <p className="muted">
                          Square portrait recommended (PNG, JPG, or WEBP up to 5 MB). Stored
                          securely in Cloudinary.
                        </p>
                        <div className="avatar-btn-group">
                          <input
                            ref={photoRef}
                            type="file"
                            accept="image/png,image/jpeg,image/webp"
                            className="sr-only"
                            onChange={handlePhotoUpload}
                          />
                          <button
                            type="button"
                            className="button secondary small"
                            disabled={uploadingPhoto}
                            onClick={() => photoRef.current?.click()}
                          >
                            <Camera size={15} />{' '}
                            {uploadingPhoto
                              ? 'Uploading…'
                              : form.photoUrl
                                ? 'Replace photo'
                                : 'Upload photo'}
                          </button>
                          {form.photoUrl && (
                            <button
                              type="button"
                              className="button-danger-ghost"
                              onClick={() =>
                                setForm((v) => ({ ...v, photoUrl: '', photoPublicId: '' }))
                              }
                            >
                              <Trash2 size={14} /> Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="form-grid">
                      <label>
                        Primary social platform *
                        <CustomSelect
                          ariaLabel="Primary social platform"
                          value={form.primaryPlatform}
                          onChange={(val) => update('primaryPlatform', val)}
                          options={PLATFORMS.map((p) => ({ value: p, label: p }))}
                        />
                      </label>
                      <label>
                        Primary profile URL *
                        <input
                          type="url"
                          required
                          maxLength={500}
                          pattern="https?://.*"
                          value={form.socialUrl}
                          onChange={(e) => update('socialUrl', e.target.value)}
                          placeholder="https://instagram.com/yourhandle"
                        />
                      </label>
                      <label>
                        Intro / showcase video link
                        <input
                          type="url"
                          maxLength={500}
                          pattern="(https?://.*)?"
                          value={form.introVideoUrl}
                          onChange={(e) => update('introVideoUrl', e.target.value)}
                          placeholder="https://youtube.com/watch?v=... (optional)"
                        />
                      </label>
                      <label>
                        Portfolio / website link
                        <input
                          type="url"
                          maxLength={500}
                          pattern="(https?://.*)?"
                          value={form.portfolio}
                          onChange={(e) => update('portfolio', e.target.value)}
                          placeholder="https://yourportfolio.com (optional)"
                        />
                      </label>
                      <label>
                        Instagram URL (optional)
                        <input
                          type="url"
                          maxLength={500}
                          pattern="(https?://.*)?"
                          value={form.instagram}
                          onChange={(e) => update('instagram', e.target.value)}
                          placeholder="https://instagram.com/..."
                        />
                      </label>
                      <label>
                        YouTube URL (optional)
                        <input
                          type="url"
                          maxLength={500}
                          pattern="(https?://.*)?"
                          value={form.youtube}
                          onChange={(e) => update('youtube', e.target.value)}
                          placeholder="https://youtube.com/@..."
                        />
                      </label>
                    </div>
                  </div>
                </>
              )}

              {step === 3 && (
                <>
                  <h2>Let your work do the talking.</h2>
                  <p className="muted">
                    Share your creative journey, signature milestones, and the impact you have built
                    with your community.
                  </p>
                  <div className="form-stack">
                    <label>
                      Introduction &amp; impact statement *
                      <textarea
                        required
                        minLength={30}
                        maxLength={2000}
                        rows={8}
                        value={form.bio}
                        onChange={(e) => update('bio', e.target.value)}
                        placeholder="What do you create? Who do you inspire? Highlight original work, campaigns, or community impact the jury should know."
                      />
                      <small className="character-count">
                        {form.bio.length} / 2,000 characters · minimum 30
                      </small>
                    </label>
                  </div>
                </>
              )}

              {step === 4 && (
                <>
                  <h2>Ready for your moment?</h2>
                  <p className="muted">
                    Review your nomination carefully before submitting it to the OCAI 2026 Jury.
                  </p>
                  <div className="review-summary">
                    <div className="detail-identity">
                      {form.photoUrl && (
                        <img
                          src={form.photoUrl}
                          alt={form.nomineeName}
                          className="detail-nominee-photo"
                        />
                      )}
                      <div>
                        <h3>{form.nomineeName}</h3>
                        {form.creatorHandle && (
                          <p className="detail-handle">@{form.creatorHandle.replace(/^@/, '')}</p>
                        )}
                        <p>{award.title}</p>
                      </div>
                    </div>
                    <dl>
                      <div>
                        <dt>Age group</dt>
                        <dd>{form.ageGroup} years</dd>
                      </div>
                      <div>
                        <dt>Email</dt>
                        <dd>{form.email}</dd>
                      </div>
                      <div>
                        <dt>Mobile</dt>
                        <dd>
                          {form.mobile}
                          {form.whatsappAvailable ? ' · WhatsApp' : ''}
                        </dd>
                      </div>
                      {(form.city || form.state) && (
                        <div>
                          <dt>Location</dt>
                          <dd>{[form.city, form.state].filter(Boolean).join(', ')}</dd>
                        </div>
                      )}
                      <div>
                        <dt>{form.primaryPlatform}</dt>
                        <dd>{form.socialUrl}</dd>
                      </div>
                      {form.introVideoUrl && (
                        <div>
                          <dt>Showcase video</dt>
                          <dd>{form.introVideoUrl}</dd>
                        </div>
                      )}
                    </dl>
                    <h4>Creator introduction</h4>
                    <p className="preserve">{form.bio}</p>
                    {form.ageGroup === '8-17' && (
                      <p style={{ marginTop: 10 }}>
                        <ShieldCheck size={16} style={{ display: 'inline', marginRight: 6 }} />
                        Guardian: {form.guardianName} · Consent confirmed
                      </p>
                    )}
                  </div>
                  <div className="info-note">
                    <Info size={18} />
                    <span>
                      This uses one of your two category nominations. Duplicate submissions in the
                      same category are not permitted.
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
                  <span>Step {step} of 4</span>
                )}
                <button className="button" disabled={busy || (user?.nominationCount ?? 0) >= 2}>
                  {busy ? 'Submitting…' : step === 4 ? 'Submit nomination' : 'Continue'}
                  {step === 4 ? <Send size={16} /> : <ChevronRight size={16} />}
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
        eyebrow="YOUR CREATOR HUB"
        title={`Your journey, ${user?.name.split(' ')[0]}.`}
        description="Track every nomination, read jury remarks, and print your official confirmation pass."
        action={
          <div className="avatar-btn-group">
            <Link className="button secondary" to="/settings">
              Profile &amp; 2FA
            </Link>
            <Link className="button" to="/awards">
              <Plus size={18} /> Explore awards
            </Link>
          </div>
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
        <CustomSelect
          compact
          ariaLabel="Filter nominations by status"
          value={status}
          onChange={(val) => {
            setStatus(val);
            setPage(1);
          }}
          options={[
            { value: '', label: 'All statuses' },
            { value: 'Pending', label: 'Pending' },
            { value: 'Accepted', label: 'Accepted' },
            { value: 'Rejected', label: 'Rejected' },
          ]}
        />
      </div>
      {loading ? (
        <NominationsGridSkeleton count={2} />
      ) : error ? (
        <ErrorBox message={error} retry={reload} />
      ) : data?.items.length ? (
        <div className="my-nominations">
          {data.items.map((n, index) => (
            <article className="nomination-card" key={n._id}>
              <div className="nomination-card-head">
                <div className="nomination-card-id">
                  {n.photoUrl && (
                    <img src={n.photoUrl} alt={n.nomineeName} className="nomination-thumb" />
                  )}
                  <span className="discipline-code">ENTRY 0{index + 1}</span>
                </div>
                <Status value={n.status} />
              </div>
              <h3>{n.awardTitle}</h3>
              <p>
                {n.nomineeName}{' '}
                <span>· {n.nominateFor === 'self' ? 'Self nomination' : 'Nominated by you'}</span>
              </p>
              <code>{n.nominationId}</code>
              <NominationTimeline status={n.status} />
              {n.remarks && (
                <p className="nomination-remark-preview">
                  <strong>Jury note:</strong> {n.remarks}
                </p>
              )}
              <div className="nomination-card-bottom">
                <span>
                  <Clock3 size={15} /> {formatDate(n.createdAt)}
                </span>
                <button className="text-button" onClick={() => setSelected(n)}>
                  View pass &amp; details <ChevronRight size={16} />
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
        <Modal title="Official nomination pass" onClose={() => setSelected(null)}>
          <NominationDetails item={selected} allowPrint />
        </Modal>
      )}
    </div>
  );
}
