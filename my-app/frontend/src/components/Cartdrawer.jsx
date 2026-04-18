import { useCart } from '../context/CartContext';
import { useNavigate } from 'react-router-dom';
import './style/Cartdrawer.css';

const API = 'http://localhost:5000';

export default function CartDrawer() {
  const { cartItems, cartOpen, setCartOpen, cartTotal, updateQuantity, removeFromCart, cartCount } = useCart();
  const navigate = useNavigate();

  const formatPrice = (p) => `Rs. ${parseFloat(p).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

  const handleCheckout = () => {
    setCartOpen(false);
    navigate('/checkout');
  };

  return (
    <>
      {/* Overlay */}
      {cartOpen && (
        <div className="cd-overlay" onClick={() => setCartOpen(false)} />
      )}

      {/* Drawer */}
      <div className={`cd-drawer ${cartOpen ? 'cd-drawer--open' : ''}`}>

        {/* Header */}
        <div className="cd-header">
          <div className="cd-header__left">
            <h2 className="cd-title">Your Cart</h2>
            {cartCount > 0 && <span className="cd-count">{cartCount}</span>}
          </div>
          <button className="cd-close" onClick={() => setCartOpen(false)}>✕</button>
        </div>

        {/* Items */}
        <div className="cd-items">
          {cartItems.length === 0 ? (
            <div className="cd-empty">
              <div className="cd-empty__icon">🛒</div>
              <p>Your cart is empty</p>
              <button className="cd-btn-browse" onClick={() => setCartOpen(false)}>
                Browse Products
              </button>
            </div>
          ) : (
            cartItems.map(item => (
              <div key={item.id} className="cd-item">
                <div className="cd-item__img">
                  {item.image_url
                    ? <img src={`${API}${item.image_url}`} alt={item.name} />
                    : <span>🌿</span>
                  }
                </div>
                <div className="cd-item__info">
                  <p className="cd-item__name">{item.name}</p>
                  <p className="cd-item__shop">{item.shop_name}</p>
                  <p className="cd-item__price">{formatPrice(item.price)}</p>
                </div>
                <div className="cd-item__controls">
                  <div className="cd-qty">
                    <button onClick={() => updateQuantity(item.id, item.quantity - 1)}
                      disabled={item.quantity <= 1}>−</button>
                    <span>{item.quantity}</span>
                    <button onClick={() => updateQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}>+</button>
                  </div>
                  <button className="cd-remove" onClick={() => removeFromCart(item.id)}>🗑️</button>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {cartItems.length > 0 && (
          <div className="cd-footer">
            <div className="cd-total">
              <span>Total</span>
              <strong>{formatPrice(cartTotal)}</strong>
            </div>
            <button className="cd-checkout-btn" onClick={handleCheckout}>
              Proceed to Checkout →
            </button>
          </div>
        )}
      </div>
    </>
  );
}