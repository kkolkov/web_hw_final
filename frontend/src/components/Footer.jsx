function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-content">
          <div className="footer-section">
            <h3>LightFactory</h3>
            <p>Качественные лампы для вашего дома и офиса</p>
            <div className="social-links">
              <a href="#">VK</a>
              <a href="#">Telegram</a>
              <a href="#">WhatsApp</a>
            </div>
          </div>
          <div className="footer-section">
            <h4>Каталог</h4>
            <ul>
              <li><a href="#">LED лампы</a></li>
              <li><a href="#">Галогенные лампы</a></li>
              <li><a href="#">Энергосберегающие</a></li>
              <li><a href="#">Умные лампы</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Информация</h4>
            <ul>
              <li><a href="#">О компании</a></li>
              <li><a href="#">Доставка</a></li>
              <li><a href="#">Оплата</a></li>
              <li><a href="#">Гарантия</a></li>
            </ul>
          </div>
          <div className="footer-section">
            <h4>Контакты</h4>
            <p>8 (800) 123-45-67</p>
            <p>info@lightfactory.ru</p>
            <p>Москва, ул. Промышленная, 15</p>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2024 LightFactory. Все права защищены.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
