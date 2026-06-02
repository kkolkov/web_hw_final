import { Routes, Route } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Header from './components/Header';
import Footer from './components/Footer';
import Home from './pages/Home';
import Catalog from './pages/Catalog';
import Product from './pages/Product';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import OrderConfirmation from './pages/OrderConfirmation';
import { selectCartTotalCount } from './store/slices/cartSlice';

// Admin imports
import AdminLayout from './components/admin/AdminLayout';
import AdminLogin from './pages/admin/Login';
import AdminDashboard from './pages/admin/Dashboard';
import AdminProducts from './pages/admin/Products';
import AdminOrders from './pages/admin/Orders';

function App() {
  const cartCount = useSelector(selectCartTotalCount);

  return (
    <div className="app">
      <Routes>
        {/* User Routes */}
        <Route path="/" element={<><Header cartCount={cartCount} /><Home /><Footer /></>} />
        <Route path="/catalog" element={<><Header cartCount={cartCount} /><Catalog /><Footer /></>} />
        <Route path="/product/:id" element={<><Header cartCount={cartCount} /><Product /><Footer /></>} />
        <Route path="/cart" element={<><Header cartCount={cartCount} /><Cart /><Footer /></>} />
        <Route path="/checkout" element={<><Header cartCount={cartCount} /><Checkout /><Footer /></>} />
        <Route path="/order-confirmation" element={<><Header cartCount={cartCount} /><OrderConfirmation /><Footer /></>} />

        {/* Admin Routes */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboard />} />
          <Route path="products" element={<AdminProducts />} />
          <Route path="orders" element={<AdminOrders />} />
        </Route>
      </Routes>
    </div>
  );
}

export default App;
