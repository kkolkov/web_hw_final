import { Link, useLocation } from 'react-router-dom';

function Header({ cartCount = 0 }) {
  const location = useLocation();

  const isActive = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <header className="header">
      <div className="container">
        <div className="header-top">
          <Link to="/" className="logo">
            <img src="https://images.unsplash.com/photo-1497366216548-37526070297c?w=40&h=40&fit=crop" alt="LightFactory" />
            <span>LightFactory</span>
          </Link>
          <div className="header-info">
            <div className="phone">
              <span>8 (800) 123-45-67</span>
            </div>
            <div className="work-time">
              <span>9:00 - 18:00</span>
            </div>
          </div>
        </div>
        <nav className="nav">
          <ul className="nav-menu">
            <li><Link to="/" className={isActive('/') ? 'active' : ''}>Главная</Link></li>
            <li><Link to="/catalog" className={isActive('/catalog') ? 'active' : ''}>Каталог</Link></li>
            <li><a href="#">О нас</a></li>
            <li><a href="#">Доставка</a></li>
            <li><a href="#">Контакты</a></li>
          </ul>
          <div className="nav-actions">
            <div className="search">
              <input type="text" placeholder="Поиск..." />
              <button>Поиск</button>
            </div>
            <div className="cart">
              <Link to="/cart">
                <img src="https://images.unsplash.com/photo-1544816155-12df9643f363?w=24&h=24&fit=crop" alt="Корзина" />
                <span className="cart-count">{cartCount}</span>
              </Link>
            </div>
          </div>
        </nav>
      </div>
    </header>
  );
}

export default Header;
