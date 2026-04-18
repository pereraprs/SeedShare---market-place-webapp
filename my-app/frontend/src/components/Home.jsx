import { useState, useEffect } from 'react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './style/Home.css';

const categories = [
  'All listings',
  'Vegetable seeds',
  'Herb seeds',
  'Baby plants',
  'Fruit seeds',
  'Organic',
  'Rare varieties',
];

function StarRating({ rating }) {
  const full = Math.floor(rating);
  const hasHalf = rating % 1 >= 0.5;
  return (
    <span className="stars" aria-label={`${rating} stars`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span
          key={s}
          className={
            s <= full
              ? 'star star--full'
              : s === full + 1 && hasHalf
              ? 'star star--half'
              : 'star star--empty'
          }
        >
          ★
        </span>
      ))}
      <span className="star-value">{rating.toFixed(1)}</span>
    </span>
  );
}

function ListingCard({ listing }) {
  const [added, setAdded] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();

  const handleAdd = async () => {
    if (!user) {
      alert('Please login to add items to cart');
      return;
    }
    
    const result = await addToCart(listing.id, 1);
    if (result.success) {
      setAdded(true);
      setTimeout(() => setAdded(false), 1200);
    } else {
      alert(result.error || 'Failed to add to cart');
    }
  };

  return (
    <div className="listing-card">
      {listing.badge && (
        <span className={`badge ${listing.badgeColor}`}>{listing.badge}</span>
      )}
      <div className="listing-card__img" style={{ background: listing.bgColor }}>
        {listing.image_url ? (
          <img src={`http://localhost:5000${listing.image_url}`} alt={listing.name} className="listing-card__product-img" />
        ) : (
          <span className="listing-card__emoji" role="img">
            {listing.emoji}
          </span>
        )}
      </div>
      <div className="listing-card__body">
        <p className="listing-card__name">{listing.name}</p>
        <p className="listing-card__seller">
          <span className="seller-dot" />
          {listing.seller}
        </p>
        <div className="listing-card__footer">
          <div>
            <span className="listing-card__price">{listing.price}</span>
            <span className="listing-card__unit">{listing.unit}</span>
            <div className="listing-card__rating">
              <StarRating rating={listing.rating} />
            </div>
          </div>
          <button
            className={`add-btn ${added ? 'add-btn--added' : ''}`}
            onClick={handleAdd}
            aria-label="Add to cart"
          >
            {added ? '✓' : '+'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function HomePage() {
  const [activeCategory, setActiveCategory] = useState('All listings');
  const [searchValue, setSearchValue] = useState('');
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchListings = async () => {
      try {
        setLoading(true);
        const response = await fetch('http://localhost:5000/api/products');
        if (!response.ok) throw new Error('Failed to fetch products');
        const data = await response.json();
        
        // Transform database response to match component format
        const transformedListings = data.map((product) => {
          const emojiMap = {
            'Vegetable seeds': '🌿',
            'Herb seeds': '🌱',
            'Fruit seeds': '🍓',
            'Baby plants': '🌸',
          };
          
          const colorMap = {
            'Vegetable seeds': { emoji: '#2d6a4f', bg: '#e8f5e9' },
            'Herb seeds': { emoji: '#1b7a4a', bg: '#e0f2f1' },
            'Fruit seeds': { emoji: '#e65100', bg: '#fff8e1' },
            'Baby plants': { emoji: '#c0392b', bg: '#fce4ec' },
          };
          
          const colors = colorMap[product.category] || { emoji: '#2d6a4f', bg: '#e8f5e9' };
          
          return {
            id: product.id,
            badge: null,
            badgeColor: null,
            emoji: emojiMap[product.category] ,
            emojiColor: colors.emoji,
            bgColor: colors.bg,
            name: product.name,
            seller: product.shop_name || 'Unknown Seller',
            price: `Rs. ${product.price}`,
            unit: '/pack',
            rating: 4.5,
            reviews: 0,
             image_url: product.image_url,
          };
        });
        
        setListings(transformedListings);
        setError(null);
      } catch (err) {
        setError(err.message);
        setListings([]);
      } finally {
        setLoading(false);
      }
    };

    fetchListings();
  }, []);

  return (
    <div className="home">
      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero__inner">
          <div className="hero__left">
            <p className="hero__eyebrow">Sri Lanka's Grower Marketplace</p>
            <h1 className="hero__title">
              Find rare seeds &amp; <br />
              <span className="hero__accent">baby plants</span> from
              <br />
              local growers
            </h1>
            <p className="hero__subtitle">
              Buy directly from passionate home growers and small farms.
              Heirloom varieties, organic seeds, and hand-raised seedlings.
            </p>
            <div className="hero__actions">
              <button className="btn btn--primary">Shop now</button>
            </div>
          </div>

          {/* <div className="hero__stats">
            <div className="hero__stat">
              <span className="hero__stat-num">1,240+</span>
              <span className="hero__stat-label">listings</span>
            </div>
            <div className="hero__stat">
              <span className="hero__stat-num">380+</span>
              <span className="hero__stat-label">sellers</span>
            </div>
            <div className="hero__stat">
              <span className="hero__stat-num">5,600+</span>
              <span className="hero__stat-label">orders</span>
            </div>
          </div>*/}
        </div> 
      </section>

      {/* ── Category pills ── */}
      <nav className="categories">
        <div className="categories__inner">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`category-pill ${activeCategory === cat ? 'category-pill--active' : ''}`}
              onClick={() => setActiveCategory(cat)}
            >
              <span className="category-pill__dot" />
              {cat}
            </button>
          ))}
        </div>
      </nav>

      {/* ── Main content ── */}
      <main className="content">
        {/* Search bar */}
        <div className="search-row">
          <div className="search-wrap">
            <svg className="search-icon" viewBox="0 0 20 20" fill="none">
              <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.5" />
              <path d="M13.5 13.5L17 17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              className="search-input"
              type="text"
              placeholder="Search seeds, plants, sellers…"
              value={searchValue}
              onChange={(e) => setSearchValue(e.target.value)}
            />
          </div>
        </div>

        {/* Recently listed */}
        <section className="section">
          <div className="section__header">
            <h2 className="section__title">Recently listed</h2>
            <a href="#" className="section__link">
              View all →
            </a>
          </div>
          {loading && <p className="loading">Loading products...</p>}
          {error && <p className="error">Error: {error}</p>}
          {!loading && !error && listings.length === 0 && <p className="no-products">No products available</p>}
          {!loading && !error && listings.length > 0 && (
            <div className="listings-grid">
              {listings.map((l) => (
                <ListingCard key={l.id} listing={l} />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}