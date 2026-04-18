import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import './style/AdminPanel.css';

const API = 'http://localhost:5000/api/admin';

const authHeaders = () => ({
  'Content-Type': 'application/json',
  Authorization: `Bearer ${localStorage.getItem('adminToken')}`,
});

export default function AdminPanel() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('dashboard');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [sellers, setSellers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    if (!token) navigate('/login');
  }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    if (tab === 'dashboard') {
      fetch(`${API}/stats`, { headers: authHeaders() })
        .then(r => r.json()).then(setStats);
    }
    if (tab === 'users') {
      setLoading(true);
      fetch(`${API}/users`, { headers: authHeaders() })
        .then(r => r.json()).then(data => { setUsers(data); setLoading(false); });
    }
    if (tab === 'sellers') {
      setLoading(true);
      fetch(`${API}/sellers`, { headers: authHeaders() })
        .then(r => r.json()).then(data => { setSellers(data); setLoading(false); });
    }
  }, [tab]);

  const approveSeller = async (id) => {
    const res = await fetch(`${API}/sellers/${id}/approve`, {
      method: 'PATCH', headers: authHeaders(),
    });
    if (res.ok) {
      setSellers(sellers.map(s => s.id === id ? { ...s, is_approved: true } : s));
      showToast('Seller approved');
    }
  };

  const deleteSeller = async (id) => {
    if (!window.confirm('Remove this seller?')) return;
    const res = await fetch(`${API}/sellers/${id}`, {
      method: 'DELETE', headers: authHeaders(),
    });
    if (res.ok) {
      setSellers(sellers.filter(s => s.id !== id));
      showToast('Seller removed', 'error');
    }
  };

  const deleteUser = async (id) => {
    if (!window.confirm('Delete this user? This cannot be undone.')) return;
    const res = await fetch(`${API}/users/${id}`, {
      method: 'DELETE', headers: authHeaders(),
    });
    if (res.ok) {
      setUsers(users.filter(u => u.id !== id));
      showToast('User deleted', 'error');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    navigate('/login');
  };

  const formatDate = (d) =>
    new Date(d).toLocaleDateString('en-LK', {
      year: 'numeric', month: 'short', day: 'numeric',
    });

  const NAV_ITEMS = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'sellers',   label: 'Sellers'   },
    { id: 'users',     label: 'Users'     },
  ];

  const handleNavClick = (id) => {
    setTab(id);
    setSidebarOpen(false); // close sidebar on mobile after selecting
  };

  return (
    <div className="ap-page">

      {/* Toast */}
      {toast && (
        <div className={`ap-toast ap-toast--${toast.type}`}>{toast.msg}</div>
      )}

      {/* Hamburger Button (mobile only) */}
      <button
        className={`ap-hamburger ${sidebarOpen ? 'ap-hamburger--open' : ''}`}
        onClick={() => setSidebarOpen(prev => !prev)}
        aria-label="Toggle menu"
      >
        <span className="ap-hamburger__line" />
        <span className="ap-hamburger__line" />
        <span className="ap-hamburger__line" />
      </button>

      {/* Overlay (mobile only) */}
      {sidebarOpen && (
        <div
          className="ap-overlay ap-overlay--visible"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`ap-sidebar ${sidebarOpen ? 'ap-sidebar--open' : ''}`}>
        <div className="ap-sidebar__brand">
          <div className="ap-sidebar__name">SeedShare</div>
          <div className="ap-sidebar__role">Admin Panel</div>
        </div>

        <nav className="ap-nav">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              className={`ap-nav__item ${tab === item.id ? 'ap-nav__item--active' : ''}`}
              onClick={() => handleNavClick(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button className="ap-sidebar__logout" onClick={handleLogout}>
          Logout
        </button>
      </aside>

      {/* Main Content */}
      <main className="ap-main">

        {/* DASHBOARD */}
        {tab === 'dashboard' && (
          <div className="ap-section">
            <div className="ap-section__head">
              <h1 className="ap-title">Dashboard</h1>
              <p className="ap-subtitle">SeedShare platform overview</p>
            </div>

            <div className="ap-stats">
              {[
                { label: 'Total Users',      value: stats?.totalUsers      },
                { label: 'Total Sellers',    value: stats?.totalSellers    },
                { label: 'Pending Approval', value: stats?.pendingSellers  },
                { label: 'Approved Sellers', value: stats?.approvedSellers },
              ].map(stat => (
                <div key={stat.label} className="ap-stat">
                  <div className="ap-stat__value">{stat.value ?? '—'}</div>
                  <div className="ap-stat__label">{stat.label}</div>
                </div>
              ))}
            </div>

            {stats?.pendingSellers > 0 && (
              <div className="ap-alert">
                <span>
                  <strong>{stats.pendingSellers}</strong> seller registration
                  {stats.pendingSellers > 1 ? 's' : ''} waiting for approval
                </span>
                <button onClick={() => setTab('sellers')}>Review now</button>
              </div>
            )}
          </div>
        )}

        {/* SELLERS */}
        {tab === 'sellers' && (
          <div className="ap-section">
            <div className="ap-section__head">
              <h1 className="ap-title">Sellers</h1>
              <p className="ap-subtitle">{sellers.length} total sellers</p>
            </div>

            {loading ? (
              <div className="ap-loading">Loading...</div>
            ) : (
              <div className="ap-table-wrap">
                <table className="ap-table">
                  <thead>
                    <tr>
                      <th>Shop Name</th>
                      <th>Full Name</th>
                      <th>NIC</th>
                      <th>Email</th>
                      <th>Location</th>
                      <th>Registered</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sellers.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="ap-empty">No sellers found.</td>
                      </tr>
                    ) : sellers.map(s => (
                      <tr key={s.id}>
                        <td><strong>{s.shop_name}</strong></td>
                        <td>{s.full_name}</td>
                        <td><code>{s.nic_number}</code></td>
                        <td>{s.email}</td>
                        <td>{s.location || '—'}</td>
                        <td>{formatDate(s.created_at)}</td>
                        <td>
                          <span className={`ap-badge ${s.is_approved ? 'ap-badge--approved' : 'ap-badge--pending'}`}>
                            {s.is_approved ? 'Approved' : 'Pending'}
                          </span>
                        </td>
                        <td className="ap-actions">
                          {!s.is_approved && (
                            <button className="ap-btn ap-btn--approve" onClick={() => approveSeller(s.id)}>
                              Approve
                            </button>
                          )}
                          <button className="ap-btn ap-btn--delete" onClick={() => deleteSeller(s.id)}>
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="ap-section">
            <div className="ap-section__head">
              <h1 className="ap-title">Users</h1>
              <p className="ap-subtitle">{users.length} registered users</p>
            </div>

            {loading ? (
              <div className="ap-loading">Loading...</div>
            ) : (
              <div className="ap-table-wrap">
                <table className="ap-table">
                  <thead>
                    <tr>
                      <th>Full Name</th>
                      <th>Email</th>
                      <th>Phone</th>
                      <th>Role</th>
                      <th>Joined</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="ap-empty">No users found.</td>
                      </tr>
                    ) : users.map(u => (
                      <tr key={u.id}>
                        <td><strong>{u.full_name}</strong></td>
                        <td>{u.email}</td>
                        <td>{u.phone || '—'}</td>
                        <td>
                          <span className={`ap-badge ap-badge--${u.role}`}>
                            {u.role === 'admin' ? 'Admin' : u.role === 'seller' ? 'Seller' : 'Buyer'}
                          </span>
                        </td>
                        <td>{formatDate(u.created_at)}</td>
                        <td>
                          {u.role !== 'admin' && (
                            <button className="ap-btn ap-btn--delete" onClick={() => deleteUser(u.id)}>
                              Delete
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

      </main>
    </div>
  );
}