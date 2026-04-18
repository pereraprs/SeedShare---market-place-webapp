import { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [seller, setSeller] = useState(null);
  const [loading, setLoading] = useState(true);

  // On app load, restore user from localStorage
  useEffect(() => {
    const token = localStorage.getItem('token');
    const savedUser = localStorage.getItem('user');
    const savedSeller = localStorage.getItem('seller');

    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
        if (savedSeller) setSeller(JSON.parse(savedSeller));
      } catch {
        localStorage.removeItem('user');
        localStorage.removeItem('seller');
        localStorage.removeItem('token');
      }
    }
    setLoading(false);
  }, []);

  // Call this after login
  const login = (userData, sellerData = null) => {
    setUser(userData);
    setSeller(sellerData);
    localStorage.setItem('user', JSON.stringify(userData));
    if (sellerData) localStorage.setItem('seller', JSON.stringify(sellerData));
  };

  // Call this after seller registration
  const updateSeller = (sellerData) => {
    setSeller(sellerData);
    // Update user role to seller
    const updatedUser = { ...user, role: 'seller' };
    setUser(updatedUser);
    localStorage.setItem('user', JSON.stringify(updatedUser));
    localStorage.setItem('seller', JSON.stringify(sellerData));
  };

  // Fetch fresh seller data from backend (to update approval status)
  const refreshSellerStatus = async () => {
    try {
      const token = localStorage.getItem('token');
      if (!token) return;

      const response = await fetch('http://localhost:5000/api/auth/seller', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setSeller(data.seller);
        localStorage.setItem('seller', JSON.stringify(data.seller));
        return data.seller;
      }
    } catch (error) {
      console.error('Error refreshing seller status:', error);
    }
  };

  const logout = () => {
    setUser(null);
    setSeller(null);
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('seller');
  };

  return (
    <AuthContext.Provider value={{ user, seller, login, logout, updateSeller, refreshSellerStatus, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);