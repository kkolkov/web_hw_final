import { useSelector, useDispatch } from 'react-redux';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect } from 'react';
import { selectAuthUser, selectIsAuthenticated, logout } from '../../store/slices/authSlice';

function AdminLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector(selectAuthUser);
  const isAuthenticated = useSelector(selectIsAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/admin/login');
    }
  }, [isAuthenticated, navigate]);

  const handleLogout = async () => {
    await dispatch(logout());
    navigate('/admin/login');
  };

  if (!isAuthenticated) {
    return null;
  }

  const navLinkStyle = ({ isActive }) => ({
    display: 'block',
    padding: '12px 20px',
    color: isActive ? '#667eea' : '#666',
    textDecoration: 'none',
    borderLeft: isActive ? '3px solid #667eea' : '3px solid transparent',
    background: isActive ? '#f5f3ff' : 'transparent',
    transition: 'all 0.2s'
  });

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      {/* Sidebar */}
      <aside style={{
        width: '250px',
        background: '#fff',
        borderRight: '1px solid #e0e0e0',
        position: 'fixed',
        height: '100vh',
        overflowY: 'auto'
      }}>
        <div style={{ padding: '20px', borderBottom: '1px solid #e0e0e0' }}>
          <h2 style={{ margin: 0, fontSize: '20px', color: '#333' }}>LightFactory</h2>
          <p style={{ margin: '5px 0 0', fontSize: '12px', color: '#999' }}>Панель управления</p>
        </div>

        <nav style={{ padding: '20px 0' }}>
          <NavLink to="/admin" end style={navLinkStyle}>
            <span style={{ marginRight: '10px' }}>📊</span> Обзор
          </NavLink>
          <NavLink to="/admin/products" style={navLinkStyle}>
            <span style={{ marginRight: '10px' }}>📦</span> Товары
          </NavLink>
          <NavLink to="/admin/orders" style={navLinkStyle}>
            <span style={{ marginRight: '10px' }}>🛒</span> Заказы
          </NavLink>
        </nav>

        <div style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          padding: '20px',
          borderTop: '1px solid #e0e0e0'
        }}>
          <div style={{ marginBottom: '15px' }}>
            <p style={{ margin: 0, fontWeight: '500', color: '#333' }}>{user?.name || user?.username}</p>
            <p style={{ margin: '3px 0 0', fontSize: '12px', color: '#999' }}>{user?.role}</p>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '10px',
              background: '#f5f5f5',
              border: '1px solid #ddd',
              borderRadius: '5px',
              cursor: 'pointer',
              color: '#666'
            }}
          >
            🚪 Выйти
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main style={{
        marginLeft: '250px',
        flex: 1,
        background: '#f5f7fa',
        minHeight: '100vh'
      }}>
        <div style={{ padding: '30px' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

export default AdminLayout;
