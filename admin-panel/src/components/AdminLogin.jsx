import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import './style/AdminLogin.css';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      setError('Email and password are required.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('http://localhost:5000/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: form.email, password: form.password }),
      });

      const data = await res.json();

      if (!res.ok) throw new Error(data.message || 'Login failed.');

      // Save admin token and user info
      localStorage.setItem('adminToken', data.token);
      localStorage.setItem('adminUser', JSON.stringify(data.user));

      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="al-page">
   

     
      <div className="al-form-side">
        <div className="al-card">

          <div className="al-card__head">
            
            <h2 className="al-title">Admin Login</h2>
            <p className="al-subtitle">Restricted to authorized personnel only</p>
          </div>

          {error && (
            <div className="al-error">
              <span>!</span> {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="al-form">

            <div className="al-field">
              <label className="al-label">Admin Email</label>
              <input
                className="al-input"
                type="email"
                name="email"
                placeholder="admin@seedshare.lk"
                value={form.email}
                onChange={handleChange}
                autoComplete="email"
              />
            </div>

            <div className="al-field">
              <label className="al-label">Password</label>
              <div className="al-input-wrap">
                <input
                  className="al-input"
                  type={showPass ? 'text' : 'password'}
                  name="password"
                  placeholder="Enter admin password"
                  value={form.password}
                  onChange={handleChange}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="al-eye"
                  onClick={() => setShowPass(v => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  title={showPass ? 'Hide password' : 'Show password'}
                >
                  {showPass ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            <button className="al-btn" type="submit" disabled={loading}>
              {loading ? <span className="al-spinner" /> : 'Access Admin Panel'}
            </button>

          </form>

          <p className="al-back">
            <a href="http://localhost:3001">Back to SeedShare</a>
          </p>

        </div>
      </div>
    </div>
  );
}