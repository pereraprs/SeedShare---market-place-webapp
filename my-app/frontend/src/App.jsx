import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Header from './components/Head';
import Home from './components/Home';
import Login from './components/Login';
import Footer from './components/Footer';
import Register from './components/Register';
import SellerRegistrater from './components/SellerRegistrater';
import SellerDashboard from './components/SellerDashboard';
import Checkout from './components/Checkout';
import CartDrawer from './components/Cartdrawer';

export default function App() {
  return (
    <Router>
      <div className="App">
        <Header />
        <CartDrawer />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/SellerRegister" element={<SellerRegistrater />} />
            <Route path="/seller-dashboard" element={<SellerDashboard />} />
          <Route path="/checkout" element={<Checkout />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </Router>
  );
}
