import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useCart } from '../context/CartContext';
import "./style/Head.css";



const SearchIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" className="search-icon">
    <circle cx="6.5" cy="6.5" r="4" stroke="#81c784" strokeWidth="1.5" />
    <path d="M10 10l3 3" stroke="#81c784" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
);

const CartIcon = () => (
  <svg viewBox="0 0 20 20" fill="none" className="action-icon">
    <path d="M2 3h2l2.5 9h8l2-6H6" stroke="#a5d6a7" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    <circle cx="8.5" cy="15.5" r="1" fill="#a5d6a7" />
    <circle cx="14.5" cy="15.5" r="1" fill="#a5d6a7" />
  </svg>
);

// const NAV_LINKS = ["Growers", "Community", "Learn"];

const CATEGORIES = [
  "Vegetable seeds",
  "Herb seeds",
  "Baby plants",
  "Fruit seeds",
];

export default function Header({ cartCount = 0, activeGrowers  }) {
  const [activeNav, setActiveNav]           = useState("Browse");
  const [activeCategory, setActiveCategory] = useState("Vegetable seeds");
  const [searchQuery, setSearchQuery]       = useState("");

  const { user, seller, logout, refreshSellerStatus } = useAuth();
  const { cartCount: contextCartCount, setCartOpen } = useCart();
  const navigate = useNavigate();

  // Refresh seller approval status when component mounts
  useEffect(() => {
    if (user?.role === 'seller') {
      refreshSellerStatus();
    }
  }, [user?.role, refreshSellerStatus]);

  const handleStartSelling = () => {
    if (!user) {
      navigate("/register");
    } else if (user.role === 'seller') {
      // Already a seller — go to seller dashboard (future)
      navigate("/seller-dashboard");
    } else {
      navigate("/SellerRegister");
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const LeafIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 20A7 7 0 014 13c0-4 3-7 7-8 4 1 7 4 7 8a7 7 0 01-7 7z" />
    <path d="M11 20V9" />
  </svg>
);

  // Determine button label and style based on seller status
  const getSellerButton = () => {
    if (!user) {
      return (
        <button className="btn-sell" onClick={handleStartSelling}>
          Start selling
        </button>
      );
    }

    if (user.role === 'seller') {
      if (seller && seller.is_approved) {
        // Approved seller
        return (
          <button className="btn-sell btn-sell--approved" onClick={handleStartSelling}>
            My Shop
          </button>
        );
      } else {
        // Pending approval
        return (
          <button className="btn-sell btn-sell--pending" disabled>
           Pending Approval
          </button>
        );
      }
    }

    // Logged in but not a seller yet
    return (
      <button className="btn-sell" onClick={handleStartSelling}>
        Start selling
      </button>
    );
  };

  return (
    <header className="site-header">

      {/* ── Main bar ── */}
      <div className="header-main">

        {/* Logo */}
        <a href="/" className="logo">
          <span className="auth-brand__icon"><LeafIcon /></span>
          <div className="logo-text">
            <span className="logo-name">SeedShare</span>
            <span className="logo-tagline">Sri Lanka's Grower Marketplace</span>
          </div>
        </a>

        {/* Nav */}
        {/* <nav className="main-nav">
          {NAV_LINKS.map((link) => (
            <a
              key={link}
              href="#"
              className={`nav-link ${activeNav === link ? "active" : ""}`}
              onClick={(e) => { e.preventDefault(); setActiveNav(link); }}
            >
              {link}
            </a>
          ))}
        </nav> */}

        {/* Search */}
        <div className="search-bar">
          <SearchIcon />
          <input
            type="text"
            placeholder="Search seeds, plants…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>

        {/* Actions */}
        <div className="header-actions">
          <button className="icon-btn" title="Cart" aria-label="Cart" onClick={() => setCartOpen(true)}>
            <CartIcon />
            {contextCartCount > 0 && <span className="cart-badge">{contextCartCount}</span>}
          </button>

          {user ? (
            <>
              <span className="user-email">{user.email}</span>
              <button className="btn-signin" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <button className="btn-signin" onClick={() => navigate("/login")}>
              Sign in
            </button>
          )}

          {getSellerButton()}
        </div>
      </div>

      {/* ── Sub nav / category bar ── */}
      <div className="sub-nav">
        <div className="category-links">
          {CATEGORIES.map((cat) => (
            <a
              key={cat}
              href="#"
              className={`category-link ${activeCategory === cat ? "active" : ""}`}
              onClick={(e) => { e.preventDefault(); setActiveCategory(cat); }}
            >
              <span className="dot" />
              {cat}
            </a>
          ))}
        </div>
        <div className="active-growers">
          <span className="pulse-dot" />
          {activeGrowers} growers active
        </div>
      </div>

    </header>
  );
}