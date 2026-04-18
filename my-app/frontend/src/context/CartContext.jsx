import { createContext, useContext, useState, useEffect } from 'react';
import { useAuth } from './AuthContext';

const CartContext = createContext();

const API = 'http://localhost:5000';

export const CartProvider = ({ children }) => {
  const { user } = useAuth();
  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const authHeaders = () => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${localStorage.getItem('token')}`,
  });

  // Fetch cart when user logs in
  useEffect(() => {
    if (user) fetchCart();
    else setCartItems([]);
  }, [user]);

  const fetchCart = async () => {
    try {
      const res = await fetch(`${API}/api/cart`, { headers: authHeaders() });
      const data = await res.json();
      setCartItems(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Cart fetch error:', err);
    }
  };

  const addToCart = async (product_id, quantity = 1) => {
    if (!user) return { error: 'Please login to add items to cart.' };
    setLoading(true);
    try {
      const res = await fetch(`${API}/api/cart`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ product_id, quantity }),
      });
      const data = await res.json();
      if (res.ok) {
        await fetchCart();
        setCartOpen(true);
        return { success: true };
      }
      return { error: data.message };
    } catch {
      return { error: 'Failed to add to cart.' };
    } finally {
      setLoading(false);
    }
  };

  const updateQuantity = async (cartItemId, quantity) => {
    try {
      const res = await fetch(`${API}/api/cart/${cartItemId}`, {
        method: 'PATCH',
        headers: authHeaders(),
        body: JSON.stringify({ quantity }),
      });
      if (res.ok) await fetchCart();
    } catch (err) {
      console.error(err);
    }
  };

  const removeFromCart = async (cartItemId) => {
    try {
      await fetch(`${API}/api/cart/${cartItemId}`, {
        method: 'DELETE',
        headers: authHeaders(),
      });
      setCartItems(cartItems.filter(i => i.id !== cartItemId));
    } catch (err) {
      console.error(err);
    }
  };

  const clearCart = () => setCartItems([]);

  const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const cartTotal = cartItems.reduce((sum, i) => sum + (parseFloat(i.price) * i.quantity), 0);

  return (
    <CartContext.Provider value={{
      cartItems, cartOpen, setCartOpen,
      cartCount, cartTotal, loading,
      addToCart, updateQuantity, removeFromCart,
      clearCart, fetchCart,
    }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);