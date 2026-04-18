import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './style/SellerDashboard.css';

const API = 'http://localhost:5000';
const CATEGORIES = ['Vegetable seeds', 'Herb seeds', 'Fruit seeds', 'Baby plants'];

export default function SellerDashboard() {
  const { user, seller } = useAuth();
  const navigate = useNavigate();

  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [preview, setPreview] = useState(null);

  const [form, setForm] = useState({
    name: '',
    price: '',
    category: '',
    description: '',
    stock: '',
    image: null,
  });

  const authHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  // Redirect if not approved seller
  useEffect(() => {
    if (!user) { navigate('/login'); return; }
    if (user.role !== 'seller') { navigate('/'); return; }
  }, [user]);

  // Fetch products
  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/products/my-products`, {
        headers: authHeaders(),
      });
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (err) {
      showToast('Failed to load products.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (file) {
      setForm({ ...form, image: file });
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name || !form.price || !form.category) {
      showToast('Name, price and category are required.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('name', form.name);
      formData.append('price', form.price);
      formData.append('category', form.category);
      formData.append('description', form.description);
      formData.append('stock', form.stock || 0);
      if (form.image) formData.append('image', form.image);

      const res = await fetch(`${API}/api/products`, {
        method: 'POST',
        headers: authHeaders(),
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message);

      showToast('Product added! 🌱');
      setProducts([data.product, ...products]);
      resetForm();
    } catch (err) {
      showToast(err.message || 'Failed to add product.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    try {
      const res = await fetch(`${API}/api/products/${id}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      if (res.ok) {
        setProducts(products.filter(p => p.id !== id));
        showToast('Product deleted.', 'error');
      }
    } catch {
      showToast('Failed to delete.', 'error');
    }
  };

  const resetForm = () => {
    setForm({ name: '', price: '', category: '', description: '', stock: '', image: null });
    setPreview(null);
    setShowForm(false);
  };

  const formatPrice = (p) => `Rs. ${parseFloat(p).toLocaleString('en-LK', { minimumFractionDigits: 2 })}`;

  return (
    <div className="sd-page">

      {/* Toast */}
      {toast && <div className={`sd-toast sd-toast--${toast.type}`}>{toast.msg}</div>}

      {/* Header */}
      <div className="sd-header">
        <div className="sd-header__left">
          <button className="sd-back" onClick={() => navigate('/')}>← Home</button>
          <div>
            <h1 className="sd-title">🏪 {seller?.shop_name || 'My Shop'}</h1>
            <p className="sd-subtitle">{seller?.location || ''} · {products.length} products</p>
          </div>
        </div>
        <button className="sd-btn-add" onClick={() => setShowForm(true)}>
          + Add Product
        </button>
      </div>

      {/* Add Product Modal */}
      {showForm && (
        <div className="sd-modal-overlay" onClick={resetForm}>
          <div className="sd-modal" onClick={e => e.stopPropagation()}>
            <div className="sd-modal__head">
              <h2>Add New Product</h2>
              <button className="sd-modal__close" onClick={resetForm}>✕</button>
            </div>

            <form onSubmit={handleSubmit} className="sd-form">

              {/* Image upload */}
              <div className="sd-image-upload">
                <label className="sd-image-label" htmlFor="image-input">
                  {preview ? (
                    <img src={preview} alt="Preview" className="sd-image-preview" />
                  ) : (
                    <div className="sd-image-placeholder">
                      <span>📷</span>
                      <p>Click to upload image</p>
                      <small>JPG, PNG, WEBP · Max 5MB</small>
                    </div>
                  )}
                </label>
                <input
                  id="image-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImage}
                  style={{ display: 'none' }}
                />
              </div>

              <div className="sd-form-row">
                <div className="sd-field">
                  <label className="sd-label">Product Name <span>*</span></label>
                  <input className="sd-input" name="name" placeholder="e.g. Cherry Tomato Seeds"
                    value={form.name} onChange={handleChange} />
                </div>
                <div className="sd-field">
                  <label className="sd-label">Price (Rs.) <span>*</span></label>
                  <input className="sd-input" name="price" type="number" min="0" step="0.01"
                    placeholder="250.00" value={form.price} onChange={handleChange} />
                </div>
              </div>

              <div className="sd-form-row">
                <div className="sd-field">
                  <label className="sd-label">Category <span>*</span></label>
                  <select className="sd-input sd-select" name="category"
                    value={form.category} onChange={handleChange}>
                    <option value="">Select category</option>
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="sd-field">
                  <label className="sd-label">Stock Quantity</label>
                  <input className="sd-input" name="stock" type="number" min="0"
                    placeholder="0" value={form.stock} onChange={handleChange} />
                </div>
              </div>

              <div className="sd-field">
                <label className="sd-label">Description <span className="sd-optional">(optional)</span></label>
                <textarea className="sd-input sd-textarea" name="description"
                  placeholder="Tell buyers about this product..."
                  rows={3} value={form.description} onChange={handleChange} />
              </div>

              <div className="sd-form-actions">
                <button type="button" className="sd-btn sd-btn--secondary" onClick={resetForm}>
                  Cancel
                </button>
                <button type="submit" className="sd-btn sd-btn--primary" disabled={submitting}>
                  {submitting ? <span className="sd-spinner" /> : '🌱 Add Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Products Grid */}
      <div className="sd-content">
        {loading ? (
          <div className="sd-loading">Loading your products...</div>
        ) : products.length === 0 ? (
          <div className="sd-empty">
            <div className="sd-empty__icon">🌱</div>
            <h3>No products yet</h3>
            <p>Add your first product to start selling!</p>
            <button className="sd-btn sd-btn--primary" onClick={() => setShowForm(true)}>
              + Add First Product
            </button>
          </div>
        ) : (
          <div className="sd-grid">
            {products.map(p => (
              <div key={p.id} className="sd-card">
                <div className="sd-card__img">
                  {p.image_url ? (
                    <img src={`${API}${p.image_url}`} alt={p.name} />
                  ) : (
                    <div className="sd-card__no-img">🌿</div>
                  )}
                  <span className="sd-card__category">{p.category}</span>
                </div>
                <div className="sd-card__body">
                  <h3 className="sd-card__name">{p.name}</h3>
                  {p.description && <p className="sd-card__desc">{p.description}</p>}
                  <div className="sd-card__footer">
                    <span className="sd-card__price">{formatPrice(p.price)}</span>
                    <span className="sd-card__stock">Stock: {p.stock}</span>
                  </div>
                </div>
                <button className="sd-card__delete" onClick={() => handleDelete(p.id)}>
                  🗑️
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}