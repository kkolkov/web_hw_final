import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { products, reviews, ratingDistribution } from '../data/products';
import ProductCard from '../components/ProductCard';
import { addToCart } from '../store/slices/cartSlice';

function Product() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const [activeTab, setActiveTab] = useState('description');
  const [activeImage, setActiveImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const product = products.find(p => p.id === parseInt(id)) || products[0];
  const relatedProducts = products.filter(p => p.id !== product.id).slice(0, 4);

  const handleAddToCart = () => {
    dispatch(addToCart({ product, quantity }));
    alert(`${product.name} (${quantity} шт.) добавлен в корзину`);
  };

  const formatPrice = (price) => {
    return price.toLocaleString('en-US') + ' RUB';
  };

  const discount = product.oldPrice
    ? Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100)
    : 0;

  return (
    <main className="main">
      <div className="container">
        <div className="product-breadcrumb">
          <Link to="/">Главная</Link> /{' '}
          <Link to="/catalog">Каталог</Link> /{' '}
          <Link to="/catalog">{product.category}</Link> /{' '}
          <span>{product.name}</span>
        </div>

        <div className="product-detail">
          <div className="product-gallery">
            <div className="main-image">
              <img src={product.images[activeImage]} alt={product.name} />
            </div>
            <div className="thumbnail-gallery">
              {product.images.map((img, idx) => (
                <img
                  key={idx}
                  src={img}
                  alt={`View ${idx + 1}`}
                  className={activeImage === idx ? 'active' : ''}
                  onClick={() => setActiveImage(idx)}
                />
              ))}
            </div>
          </div>

          <div className="product-info">
            <h1>{product.name}</h1>
            <div className="product-rating">
              <div className="stars">{product.rating}</div>
              <span>({product.reviews} reviews)</span>
            </div>

            <div className="product-price-section">
              <div className="price-current">{formatPrice(product.price)}</div>
              {product.oldPrice && <div className="price-old">{formatPrice(product.oldPrice)}</div>}
              {discount > 0 && <div className="price-discount">-{discount}%</div>}
            </div>

            <div className="product-availability">
              <span className="in-stock">In stock</span>
              <span>More than {product.stockCount} pieces available</span>
            </div>

            <div className="product-description">
              <h3>Description</h3>
              <p>{product.description}</p>
              {product.features && (
                <ul>
                  {product.features.map((feature, idx) => (
                    <li key={idx}>{feature}</li>
                  ))}
                </ul>
              )}
            </div>

            {product.specifications && (
              <div className="specifications">
                <h3>Specifications</h3>
                <table className="spec-table">
                  <tbody>
                    {Object.entries(product.specifications).slice(0, 9).map(([key, value]) => (
                      <tr key={key}>
                        <td>{key}</td>
                        <td>{value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="product-actions">
              <div className="quantity-selector">
                <button
                  className="quantity-btn minus"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                >
                  -
                </button>
                <input type="number" value={quantity} min="1" max="50" className="quantity-input" readOnly />
                <button
                  className="quantity-btn plus"
                  onClick={() => setQuantity(Math.min(50, quantity + 1))}
                >
                  +
                </button>
              </div>
              <button className="btn btn-primary btn-large" onClick={handleAddToCart}>В корзину</button>
              <button className="btn btn-outline btn-large">В избранное</button>
            </div>

            <div className="product-features">
              <div className="feature-item">
                <img src="https://images.unsplash.com/photo-1562663474-6cbb3eaa4d14?w=24&h=24&fit=crop" alt="Feature" />
                <span>Бесплатная доставка от 2000 ₽</span>
              </div>
              <div className="feature-item">
                <img src="https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=24&h=24&fit=crop" alt="Feature" />
                <span>Возврат за 14 дней</span>
              </div>
              <div className="feature-item">
                <img src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=24&h=24&fit=crop" alt="Feature" />
                <span>Официальная гарантия</span>
              </div>
            </div>
          </div>
        </div>

        <div className="product-tabs">
          <div className="tab-nav">
            <button
              className={`tab-btn ${activeTab === 'description' ? 'active' : ''}`}
              onClick={() => setActiveTab('description')}
            >
              Описание
            </button>
            <button
              className={`tab-btn ${activeTab === 'specifications' ? 'active' : ''}`}
              onClick={() => setActiveTab('specifications')}
            >
              Характеристики
            </button>
            <button
              className={`tab-btn ${activeTab === 'reviews' ? 'active' : ''}`}
              onClick={() => setActiveTab('reviews')}
            >
              Отзывы ({product.reviews})
            </button>
            <button
              className={`tab-btn ${activeTab === 'shipping' ? 'active' : ''}`}
              onClick={() => setActiveTab('shipping')}
            >
              Shipping & Payment
            </button>
          </div>

          <div className="tab-content">
            <div className={`tab-pane ${activeTab === 'description' ? 'active' : ''}`} id="description">
              <h3>Full Description</h3>
              <p>The {product.name} is a state-of-the-art lighting solution designed for modern spaces. With its advanced LED technology, this lamp provides exceptional brightness while maintaining low energy consumption.</p>
              <p>Perfect for use in living rooms, bedrooms, kitchens, and office spaces. The warm white light (2700K) creates a cozy atmosphere ideal for relaxation and work.</p>
              <h4>Key Benefits:</h4>
              <ul>
                <li>Significant energy savings compared to traditional incandescent bulbs</li>
                <li>Long service life reduces replacement costs</li>
                <li>Environmentally friendly - contains no harmful substances</li>
                <li>Instant full brightness without warm-up time</li>
                <li>Compatible with most standard lamp fixtures</li>
              </ul>
            </div>

            <div className={`tab-pane ${activeTab === 'specifications' ? 'active' : ''}`} id="specifications">
              <h3>Технические характеристики</h3>
              <table className="spec-table">
                <tbody>
                  <tr>
                    <th>Параметр</th>
                    <th>Значение</th>
                  </tr>
                  {product.specifications && Object.entries(product.specifications).map(([key, value]) => (
                    <tr key={key}>
                      <td>{key}</td>
                      <td>{value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className={`tab-pane ${activeTab === 'reviews' ? 'active' : ''}`} id="reviews">
              <h3>Отзывы покупателей</h3>
              <div className="reviews-summary">
                <div className="rating-overview">
                  <div className="rating-number">{product.rating}</div>
                  <div className="rating-stars">
                    <div className="stars">{product.rating}</div>
                    <span>{product.reviews} reviews</span>
                  </div>
                </div>
                <div className="rating-bars">
                  {ratingDistribution.map((item) => (
                    <div className="rating-bar" key={item.stars}>
                      <span>{item.stars} stars</span>
                      <div className="bar-container">
                        <div className="bar-fill" style={{ width: `${item.percentage}%` }}></div>
                      </div>
                      <span>{item.count}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="reviews-list">
                {reviews.map((review) => (
                  <div className="review-item" key={review.id}>
                    <div className="review-header">
                      <div className="reviewer-info">
                        <strong>{review.author}</strong>
                        <div className="review-rating">{review.rating.toFixed(1)}</div>
                      </div>
                      <div className="review-date">{review.date}</div>
                    </div>
                    <div className="review-text">{review.text}</div>
                    <div className="review-helpful">
                      <button>Helpful ({review.helpful})</button>
                    </div>
                  </div>
                ))}
              </div>

              <button className="btn btn-outline">Write a review</button>
            </div>

            <div className={`tab-pane ${activeTab === 'shipping' ? 'active' : ''}`} id="shipping">
              <h3>Shipping & Payment</h3>
              <div className="shipping-info">
                <h4>Shipping Methods</h4>
                <ul>
                  <li><strong>Courier delivery</strong> - Moscow and St. Petersburg (1-2 days) - 300 RUB</li>
                  <li><strong>Courier delivery</strong> - Other cities (3-5 days) - 500 RUB</li>
                  <li><strong>Post of Russia</strong> - 5-10 days - 250 RUB</li>
                  <li><strong>Self-pickup</strong> - Moscow, st. Industrial, 15 - Free</li>
                </ul>

                <h4>Payment Methods</h4>
                <ul>
                  <li>Cash upon receipt (courier)</li>
                  <li>Bank card online</li>
                  <li>Bank transfer</li>
                  <li>Payment by invoice for legal entities</li>
                </ul>

                <h4>Return Policy</h4>
                <p>You can return the product within 14 days after purchase if the product has not been used and the packaging is intact. The cost of return delivery is borne by the buyer.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="related-products">
          <h3>Похожие товары</h3>
          <div className="products-grid">
            {relatedProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export default Product;
