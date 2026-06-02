import { Link } from 'react-router-dom';
import ProductCard from '../components/ProductCard';
import { products } from '../data/products';

function Home() {
  const popularProducts = products.slice(0, 4);

  return (
    <main className="main">
      <section className="hero">
        <div className="container">
          <div className="hero-content">
            <h1>Качественные лампы для вашего дома</h1>
            <p>Широкий ассортимент осветительных приборов для любого интерьера</p>
            <Link to="/catalog" className="btn btn-primary">В каталог</Link>
          </div>
          <div className="hero-image">
            <img src="https://images.unsplash.com/photo-1565814329452-e1efa11c5b89?w=600&h=400&fit=crop" alt="Коллекция ламп" />
          </div>
        </div>
      </section>

      <section className="features">
        <div className="container">
          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon">
                <img src="https://images.unsplash.com/photo-1562663474-6cbb3eaa4d14?w=48&h=48&fit=crop" alt="Качество" />
              </div>
              <h3>Высокое качество</h3>
              <p>Только сертифицированная продукция от производителей</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <img src="https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=48&h=48&fit=crop" alt="Доставка" />
              </div>
              <h3>Быстрая доставка</h3>
              <p>Доставка по всей России в течение 3-5 дней</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <img src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=48&h=48&fit=crop" alt="Поддержка" />
              </div>
              <h3>Профессиональная поддержка</h3>
              <p>Профессиональная консультация и помощь</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon">
                <img src="https://images.unsplash.com/photo-1493612276216-ee3925520721?w=48&h=48&fit=crop" alt="Гарантия" />
              </div>
              <h3>Гарантия</h3>
              <p>Гарантийное обслуживание на всю продукцию</p>
            </div>
          </div>
        </div>
      </section>

      <section className="popular-products">
        <div className="container">
          <h2>Популярные товары</h2>
          <div className="products-grid">
            {popularProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          <div className="text-center">
            <Link to="/catalog" className="btn btn-outline">Смотреть все товары</Link>
          </div>
        </div>
      </section>

      <section className="about">
        <div className="container">
          <div className="about-content">
            <div className="about-text">
              <h2>О компании LightFactory</h2>
              <p>Мы являемся ведущим поставщиком качественных осветительных приборов. Предлагаем широкий ассортимент ламп для дома, офиса и промышленного использования.</p>
              <p>Наш каталог включает более 20 видов ламп от ведущих производителей. Вся продукция сертифицирована и имеет гарантию качества.</p>
              <ul className="about-list">
                <li>Более 10 лет на рынке</li>
                <li>Более 50 000 довольных клиентов</li>
                <li>Партнерство с ведущими производителями</li>
                <li>Профессиональный сервис и поддержка</li>
              </ul>
            </div>
            <div className="about-image">
              <img src="https://images.unsplash.com/photo-1586528116311-ad8dd3c8310d?w=400&h=300&fit=crop" alt="Наш магазин" />
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

export default Home;
