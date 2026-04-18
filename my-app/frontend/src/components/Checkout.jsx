import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import './style/Checkout.css';

const API = 'http://localhost:5000';

export default function Checkout() {
  const navigate = useNavigate();
  const { cartItems, cartTotal, clearCart } = useCart();
  const { user } = useAuth();

  const [form, setForm] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
    address: '',
    city: '',
    delivery_method: 'delivery',
    payment_method: 'cod',
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [orderId, setOrderId] = useState(null);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError('');
  };

  const formatPrice = (p) => `Rs. ${parseFloat(p).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

  const deliveryFee = form.delivery_method === 'delivery' ? 350 : 0;
  const grandTotal = cartTotal + deliveryFee;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.full_name || !form.phone || !form.address || !form.city) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      if (form.payment_method === 'cod') {
        // Cash on delivery
        const res = await fetch(`${API}/api/orders`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ ...form, total_amount: grandTotal }),
        });

        const data = await res.json();
        if (!res.ok) throw new Error(data.message);

        setOrderId(data.order.id);
        clearCart();
        setSuccess(true);
      } else {
        // Card payment — redirect to Stripe
        const res = await fetch(`${API}/api/orders/create-payment-intent`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${localStorage.getItem('token')}`,
          },
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.message);

        // Store checkout form data for after payment
        localStorage.setItem('pendingOrder', JSON.stringify(form));
        // Redirect to Stripe checkout (simplified)
        alert('Stripe payment integration — add your Stripe publishable key to complete card payments.');
      }
    } catch (err) {
      setError(err.message || 'Failed to place order.');
    } finally {
      setLoading(false);
    }
  };

  if (cartItems.length === 0 && !success) {
    return (
      <div className="co-empty">
        <div className="co-empty__icon">🛒</div>
        <h2>Your cart is empty</h2>
        <button onClick={() => navigate('/')}>← Continue Shopping</button>
      </div>
    );
  }

  if (success) {
    return (
      <div className="co-success">
        <div className="co-success__icon">✅</div>
        <h2>Order Placed!</h2>
        <p>Thank you for your order. We'll contact you shortly.</p>
        {orderId && <p className="co-order-id">Order ID: <code>{orderId.slice(0, 8).toUpperCase()}</code></p>}
        <button onClick={() => navigate('/')}>← Back to Home</button>
      </div>
    );
  }

  return (
    <div className="co-page">
      <div className="co-container">

        {/* Left — Form */}
        <div className="co-form-side">
          <div className="co-header">
            <button className="co-back" onClick={() => navigate(-1)}>← Back</button>
            <h1 className="co-title">Checkout</h1>
          </div>

          {error && <div className="co-error">⚠️ {error}</div>}

          <form onSubmit={handleSubmit}>

            {/* Delivery Details */}
            <div className="co-section">
              <h2 className="co-section-title">📦 Delivery Details</h2>

              <div className="co-row">
                <div className="co-field">
                  <label className="co-label">Full Name <span>*</span></label>
                  <input className="co-input" name="full_name"
                    value={form.full_name} onChange={handleChange}
                    placeholder="Kasun Perera" />
                </div>
                <div className="co-field">
                  <label className="co-label">Phone <span>*</span></label>
                  <input className="co-input" name="phone" type="tel"
                    value={form.phone} onChange={handleChange}
                    placeholder="07X XXX XXXX" />
                </div>
              </div>

              <div className="co-field">
                <label className="co-label">Address <span>*</span></label>
                <textarea className="co-input co-textarea" name="address"
                  value={form.address} onChange={handleChange}
                  placeholder="No. 12, Main Street" rows={2} />
              </div>

              <div className="co-field">
                <label className="co-label">City <span>*</span></label>
                <input className="co-input" name="city"
                  value={form.city} onChange={handleChange}
                  placeholder="Colombo" />
              </div>

              <div className="co-field">
                <label className="co-label">Order Notes <span className="co-optional">(optional)</span></label>
                <textarea className="co-input co-textarea" name="notes"
                  value={form.notes} onChange={handleChange}
                  placeholder="Any special instructions..." rows={2} />
              </div>
            </div>

            {/* Delivery Method */}
            <div className="co-section">
              <h2 className="co-section-title">🚚 Delivery Method</h2>
              <div className="co-options">
                <label className={`co-option ${form.delivery_method === 'delivery' ? 'co-option--active' : ''}`}>
                  <input type="radio" name="delivery_method" value="delivery"
                    checked={form.delivery_method === 'delivery'} onChange={handleChange} />
                  <div className="co-option__content">
                    <span className="co-option__icon">🚚</span>
                    <div>
                      <p className="co-option__title">Island Wide Delivery</p>
                      <p className="co-option__desc">Rs. 350 · 2-5 business days</p>
                    </div>
                  </div>
                </label>

                <label className={`co-option ${form.delivery_method === 'pickup' ? 'co-option--active' : ''}`}>
                  <input type="radio" name="delivery_method" value="pickup"
                    checked={form.delivery_method === 'pickup'} onChange={handleChange} />
                  <div className="co-option__content">
                    <span className="co-option__icon">🏪</span>
                    <div>
                      <p className="co-option__title">Pickup from Seller</p>
                      <p className="co-option__desc">Free · Coordinate with seller</p>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            {/* Payment Method */}
            <div className="co-section">
              <h2 className="co-section-title">💳 Payment Method</h2>
              <div className="co-options">
                <label className={`co-option ${form.payment_method === 'cod' ? 'co-option--active' : ''}`}>
                  <input type="radio" name="payment_method" value="cod"
                    checked={form.payment_method === 'cod'} onChange={handleChange} />
                  <div className="co-option__content">
                    <span className="co-option__icon">💵</span>
                    <div>
                      <p className="co-option__title">Cash on Delivery</p>
                      <p className="co-option__desc">Pay when you receive</p>
                    </div>
                  </div>
                </label>

                <label className={`co-option ${form.payment_method === 'card' ? 'co-option--active' : ''}`}>
                  <input type="radio" name="payment_method" value="card"
                    checked={form.payment_method === 'card'} onChange={handleChange} />
                  <div className="co-option__content">
                    <span className="co-option__icon">💳</span>
                    <div>
                      <p className="co-option__title">Card Payment</p>
                      <p className="co-option__desc">Visa, Mastercard · Secure</p>
                    </div>
                  </div>
                </label>
              </div>
            </div>

            <button className="co-submit" type="submit" disabled={loading}>
              {loading ? <span className="co-spinner" /> :
                form.payment_method === 'cod' ? '✅ Place Order' : '💳 Pay Now'}
            </button>

          </form>
        </div>

        {/* Right — Order Summary */}
        <div className="co-summary">
          <h2 className="co-summary-title">Order Summary</h2>

          <div className="co-summary-items">
            {cartItems.map(item => (
              <div key={item.id} className="co-summary-item">
                <div className="co-summary-item__img">
                  {item.image_url
                    ? <img src={`${API}${item.image_url}`} alt={item.name} />
                    : <span>🌿</span>
                  }
                </div>
                <div className="co-summary-item__info">
                  <p className="co-summary-item__name">{item.name}</p>
                  <p className="co-summary-item__shop">{item.shop_name}</p>
                  <p className="co-summary-item__qty">Qty: {item.quantity}</p>
                </div>
                <p className="co-summary-item__price">
                  {formatPrice(parseFloat(item.price) * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="co-summary-totals">
            <div className="co-summary-row">
              <span>Subtotal</span>
              <span>{formatPrice(cartTotal)}</span>
            </div>
            <div className="co-summary-row">
              <span>Delivery</span>
              <span>{deliveryFee > 0 ? formatPrice(deliveryFee) : 'Free'}</span>
            </div>
            <div className="co-summary-row co-summary-row--total">
              <span>Total</span>
              <strong>{formatPrice(grandTotal)}</strong>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}