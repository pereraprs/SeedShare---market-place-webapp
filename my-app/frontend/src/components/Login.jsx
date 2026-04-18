import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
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

export default function LoginPage({ onNavigateRegister, onLoginSuccess }) {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '', remember: false });
  const [errors, setErrors]     = useState({});
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [apiError, setApiError] = useState('');

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const validate = () => {
    const e = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = 'Enter a valid email address';
    if (!form.password) e.password = 'Password is required';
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
      const res = await fetch('http://localhost:5000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Invalid email or password');

      // Save token to localStorage
      localStorage.setItem('token', data.token);

      // Save user to context
      login(data.user);

      if (onLoginSuccess) onLoginSuccess(data.user);
      navigate('/');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">

      {/* ── Decorative side ── */}
      <aside className="auth-deco auth-deco--left" aria-hidden="true">
        <div className="auth-deco__blob auth-deco__blob--1" />
        <div className="auth-deco__blob auth-deco__blob--2" />
        <div className="auth-deco__content">
          <div className="auth-deco__logo"><LeafIcon /></div>
          <p className="auth-deco__tagline">Welcome<br />back, grower.</p>
          <ul className="auth-deco__list">
            {['Your listings are waiting','New orders to fulfil','Community updates','Seeds ready to ship'].map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </div>
      </aside>

      {/* ── Form side ── */}
      <div className="auth-form-side">
        

        <div className="auth-card">
          <div className="auth-card__head">
            <h1 className="auth-title">Sign in</h1>
            <p className="auth-subtitle">Good to see you again</p>
          </div>

          {apiError && (
            <div className="auth-alert" role="alert">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
              {apiError}
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit} noValidate>

            <div className={`auth-field ${errors.email ? 'auth-field--error' : ''}`}>
              <label className="auth-label" htmlFor="login-email">Email address</label>
              <input id="login-email" className="auth-input" type="email"
                autoComplete="email" placeholder="nimal@example.com"
                value={form.email} onChange={set('email')} />
              {errors.email && <span className="auth-error">{errors.email}</span>}
            </div>

            <div className={`auth-field ${errors.password ? 'auth-field--error' : ''}`}>
              <div className="auth-label-row">
                <label className="auth-label" htmlFor="login-password">Password</label>
                <a href="#" className="auth-forgot">Forgot password?</a>
              </div>
              <div className="auth-input-wrap">
                <input id="login-password" className="auth-input auth-input--icon"
                  type={showPass ? 'text' : 'password'}
                  autoComplete="current-password" placeholder="Your password"
                  value={form.password} onChange={set('password')} />
                <button type="button" className="auth-eye"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label="Toggle password visibility">
                  <EyeIcon open={showPass} />
                </button>
              </div>
              {errors.password && <span className="auth-error">{errors.password}</span>}
            </div>

            <label className="auth-check">
              <input type="checkbox" checked={form.remember} onChange={set('remember')} />
              <span className="auth-check__box" />
              <span className="auth-check__label">Remember me for 30 days</span>
            </label>

            <button className="auth-btn" type="submit" disabled={loading}>
              {loading ? <span className="auth-spinner" /> : 'Sign in'}
            </button>
          </form>

          <p className="auth-switch">
            Don't have an account?{' '}
            <button className="auth-link-btn" onClick={() => navigate("/register")}>
              Create one
            </button>
          </p>
        </div>
      </div>

    </div>
  );
}