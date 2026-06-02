import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import ProductCard from '../components/ProductCard';
import { products } from '../data/products';
import {
  selectCartItems,
  selectCartTotalPrice,
  updateQuantity,
  removeFromCart
} from '../store/slices/cartSlice';

function Cart() {
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);

  const handleUpdateQuantity = (id, newQuantity) => {
    if (newQuantity < 1) return;
    dispatch(updateQuantity({ id, quantity: newQuantity }));
  };

  const handleRemoveItem = (id) => {
    dispatch(removeFromCart(id));
  };

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discount = 250;
  const shipping = 300;
  const total = subtotal - discount + shipping;

  const formatPrice = (price) => {
    return price.toLocaleString('ru-RU') + ' ₽';
  };

  const recommendedProducts = products.slice(0, 4);

  if (cartItems.length === 0) {
    return (
      <main className="main">
        <div className="container">
          <div className="cart-header">
            <h1>Корзина</h1>
            <div className="cart-breadcrumb">
              <Link to="/">Главная</Link> / <Link to="/catalog">Каталог</Link> / <span>Корзина</span>
            </div>
          </div>
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <h2>Ваша корзина пуста</h2>
            <p style={{ margin: '20px 0', color: '#666' }}>Добавьте товары из каталога</p>
            <Link to="/catalog" className="btn btn-primary">Перейти в каталог</Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="main">
      <div className="container">
        <div className="cart-header">
          <h1>Корзина</h1>
          <div className="cart-breadcrumb">
            <Link to="/">Главная</Link> / <Link to="/catalog">Каталог</Link> / <span>Корзина</span>
          </div>
        </div>

        <div className="cart-content">
          <div className="cart-items">
            {cartItems.map(item => (
              <div className="cart-item" key={item.id}>
                <div className="item-image">
                  <img src={item.image} alt={item.name} />
                </div>
                <div className="item-details">
                  <h3><Link to={`/product/${item.productId}`}>{item.name}</Link></h3>
                  <p className="item-specs">{item.specs}</p>
                  <p className="item-sku">Артикул: {item.sku}</p>
                </div>
                <div className="item-price">
                  <span className="price-current">{formatPrice(item.price)}</span>
                  {item.oldPrice && <span className="price-old">{formatPrice(item.oldPrice)}</span>}
                </div>
                <div className="item-quantity">
                  <div className="quantity-selector">
                    <button
                      className="quantity-btn minus"
                      onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                    >
                      -
                    </button>
                    <input
                      type="number"
                      value={item.quantity}
                      min="1"
                      max="50"
                      className="quantity-input"
                      readOnly
                    />
                    <button
                      className="quantity-btn plus"
                      onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </div>
                <div className="item-total">
                  <span className="total-price">{formatPrice(item.price * item.quantity)}</span>
                </div>
                <div className="item-actions">
                  <button className="btn-remove" onClick={() => handleRemoveItem(item.id)}>Удалить</button>
                  <button className="btn-wishlist">В избранное</button>
                </div>
              </div>
            ))}
          </div>

          <div className="cart-sidebar">
            <div className="cart-summary">
              <h3>Итого заказа</h3>
              <div className="summary-row">
                <span>Сумма заказа ({cartItems.reduce((sum, item) => sum + item.quantity, 0)} товара)</span>
                <span className="summary-value">{formatPrice(subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Скидка:</span>
                <span className="summary-value discount">-{formatPrice(discount)}</span>
              </div>
              <div className="summary-row">
                <span>Доставка:</span>
                <span className="shipping">{formatPrice(shipping)}</span>
              </div>
              <div className="summary-divider"></div>
              <div className="summary-row total">
                <span>Итого:</span>
                <span className="total-amount">{formatPrice(total)}</span>
              </div>

              <div className="promo-code">
                <h4>Промокод</h4>
                <div className="promo-input">
                  <input type="text" placeholder="Введите промокод" />
                  <button className="btn btn-secondary">Применить</button>
                </div>
              </div>

              <div className="cart-actions">
                <Link to="/checkout" className="btn btn-primary btn-full">Оформить заказ</Link>
                <Link to="/catalog" className="btn btn-outline btn-full">Продолжить покупки</Link>
              </div>
            </div>

            <div className="shipping-info">
              <h4>Информация о доставке</h4>
              <ul>
                <li>Бесплатная доставка при заказе от 2000 ₽</li>
                <li>Экспресс доставка доступна</li>
                <li>Международная доставка</li>
              </ul>
            </div>

            <div className="payment-methods">
              <h4>Способы оплаты</h4>
              <div className="payment-icons">
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/200px-Visa_Inc._logo.svg.png" alt="Visa" style={{ height: '30px' }} />
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/200px-Mastercard-logo.svg.png" alt="Mastercard" style={{ height: '30px' }} />
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Mir_2021.svg/200px-Mir_2021.svg.png" alt="Mir" style={{ height: '30px' }} />
                <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/PayPal.svg/200px-PayPal.svg.png" alt="PayPal" style={{ height: '30px' }} />
              </div>
            </div>
          </div>
        </div>

        <div className="recommended-products">
          <h3>Вам также может понравиться</h3>
          <div className="products-grid">
            {recommendedProducts.map(product => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}

export default Cart;
