import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './style/LR.css';

const EyeIcon = ({ open }) =>
  open ? (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ) : (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
      <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  );

const LeafIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 20A7 7 0 014 13c0-4 3-7 7-8 4 1 7 4 7 8a7 7 0 01-7 7z" />
    <path d="M11 20V9" />
  </svg>
);

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

function Field({ label, id, error, children }) {
  return (
    <div className={`auth-field ${error ? 'auth-field--error' : ''}`}>
      <label className="auth-label" htmlFor={id}>{label}</label>
      {children}
      {error && <span className="auth-error">{error}</span>}
    </div>
  );
}

export default function RegisterPage({ onNavigateLogin }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    firstName: '', lastName: '', email: '',
    password: '', confirmPassword: '',
  });
  const [errors, setErrors]       = useState({});
  const [showPass, setShowPass]   = useState(false);
  const [showConf, setShowConf]   = useState(false);
  const [loading, setLoading]     = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [apiError, setApiError]   = useState('');

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const validate = () => {
    const e = {};
    if (!form.firstName.trim())  e.firstName = 'First name is required';
    if (!form.lastName.trim())   e.lastName  = 'Last name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (form.password.length < 8) e.password = 'Password must be at least 8 characters';
    if (form.password !== form.confirmPassword) e.confirmPassword = 'Passwords do not match';
    return e;
  };

  const handleSubmit = async (ev) => {
    ev.preventDefault();
    setApiError('');
    const errs = validate();
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: `${form.firstName} ${form.lastName}`,
          email: form.email,
          password: form.password,
        }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Registration failed.');

      // Save token so user is logged in right after registering
      localStorage.setItem('token', data.token);

      setSubmitted(true);
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const strength = (() => {
    const p = form.password;
    if (!p) return 0;
    let s = 0;
    if (p.length >= 8)            s++;
    if (/[A-Z]/.test(p))          s++;
    if (/[0-9]/.test(p))          s++;
    if (/[^A-Za-z0-9]/.test(p))  s++;
    return s;
  })();

  const strengthMeta = [
    null,
    { label: 'Weak',   cls: 'strength--weak'   },
    { label: 'Fair',   cls: 'strength--fair'   },
    { label: 'Good',   cls: 'strength--good'   },
    { label: 'Strong', cls: 'strength--strong' },
  ];

  if (submitted) {
    return (
      <div className="auth-page auth-page--center">
        <div className="auth-card auth-card--success">
          <div className="auth-success-icon"><CheckIcon /></div>
          <h2 className="auth-title">You're in the garden!</h2>
          <p className="auth-subtitle" style={{ marginBottom: '1.5rem' }}>
            Welcome, <strong>{form.firstName}</strong>! Your SeedShare account is ready.
          </p>
          <button className="auth-btn" onClick={() => navigate('/login')}>Go to login →</button>
        </div>
      </div>
    );
  }

  return (
    <div className="auth-page">

      {/* ── Form side ── */}
      <div className="auth-form-side">
        

        <div className="auth-card">
          <div className="auth-card__head">
            <h1 className="auth-title">Create your account</h1>
            <p className="auth-subtitle">Join Sri Lanka's grower community</p>
          </div>

          {apiError && (
            <div className="auth-alert" role="alert">
              {apiError}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>

            <div className="auth-row">
              <Field label="First name" id="firstName" error={errors.firstName}>
                <input id="firstName" className="auth-input" type="text"
                  autoComplete="given-name" placeholder="Nimal"
                  value={form.firstName} onChange={set('firstName')} />
              </Field>
              <Field label="Last name" id="lastName" error={errors.lastName}>
                <input id="lastName" className="auth-input" type="text"
                  autoComplete="family-name" placeholder="Perera"
                  value={form.lastName} onChange={set('lastName')} />
              </Field>
            </div>

            <Field label="Email address" id="email" error={errors.email}>
              <input id="email" className="auth-input" type="email"
                autoComplete="email" placeholder="nimal@example.com"
                value={form.email} onChange={set('email')} />
            </Field>

            <Field label="Password" id="password" error={errors.password}>
              <div className="auth-input-wrap">
                <input id="password" className="auth-input auth-input--icon"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="new-password" placeholder="Min. 8 characters"
                  value={form.password} onChange={set('password')} />
                <button type="button" className="auth-eye"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility">
                  <EyeIcon open={showPass} />
                </button>
              </div>
              {form.password && (
                <div className="strength-row">
                  <div className="strength-bars">
                    {[1,2,3,4].map((i) => (
                      <div key={i} className={`strength-bar ${i <= strength ? (strengthMeta[strength]?.cls || '') : ''}`} />
                    ))}
                  </div>
                  <span className={`strength-text ${strengthMeta[strength]?.cls || ''}`}>
                    {strengthMeta[strength]?.label}
                  </span>
                </div>
              )}
            </Field>

            <Field label="Confirm password" id="confirmPassword" error={errors.confirmPassword}>
              <div className="auth-input-wrap">
                <input id="confirmPassword" className="auth-input auth-input--icon"
                  type={showConf ? 'text' : 'password'}
                  autoComplete="new-password" placeholder="Repeat your password"
                  value={form.confirmPassword} onChange={set('confirmPassword')} />
                <button type="button" className="auth-eye"
                  onClick={() => setShowConf((v) => !v)}
                  aria-label="Toggle confirm password visibility">
                  <EyeIcon open={showConf} />
                </button>
              </div>
            </Field>

            <p className="auth-terms">
              By registering you agree to our{' '}
              <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
            </p>

            <button className="auth-btn" type="submit" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : 'Create account'}
            </button>
          </form>

          <p className="auth-switch">
            Already have an account?{' '}
            <button className="auth-link-btn" onClick={() => navigate('/login')}>Sign in</button>
          </p>
        </div>
      </div>

      {/* ── Decorative side ── */}
      <aside className="auth-deco" aria-hidden="true">
        <div className="auth-deco__blob auth-deco__blob--1" />
        <div className="auth-deco__blob auth-deco__blob--2" />
        <div className="auth-deco__content">
          <div className="auth-deco__logo"><LeafIcon /></div>
          <p className="auth-deco__tagline">Grow together.<br />Share abundantly.</p>
          <ul className="auth-deco__list">
            {['Buy & sell seeds locally','Connect with growers','Discover rare varieties','Secure & easy payments'].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </aside>

    </div>
  );
}