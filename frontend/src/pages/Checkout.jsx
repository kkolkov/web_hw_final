import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import {
  selectCartItems,
  selectCartTotalPrice,
  clearCart
} from '../store/slices/cartSlice';
import { createOrder, selectOrdersLoading, selectOrdersError } from '../store/slices/ordersSlice';

function Checkout() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const cartItems = useSelector(selectCartItems);
  const isLoading = useSelector(selectOrdersLoading);
  const error = useSelector(selectOrdersError);

  const [formData, setFormData] = useState({
    email: '',
    phone: '',
    firstName: '',
    lastName: '',
    address: '',
    city: '',
    postalCode: '',
    region: '',
    country: 'RU',
    shipping: 'courier',
    payment: 'card',
    orderNotes: '',
    saveAddress: false
  });

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const orderData = {
      customer: {
        email: formData.email,
        phone: formData.phone,
        firstName: formData.firstName,
        lastName: formData.lastName
      },
      shipping: {
        address: formData.address,
        city: formData.city,
        postalCode: formData.postalCode,
        region: formData.region,
        country: formData.country,
        method: formData.shipping
      },
      payment: {
        method: formData.payment
      },
      items: cartItems.map(item => ({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        sku: item.sku
      })),
      totals: {
        subtotal: subtotal,
        discount: discount,
        shipping: shippingCost,
        total: total
      },
      notes: formData.orderNotes
    };

    try {
      const result = await dispatch(createOrder(orderData)).unwrap();
      dispatch(clearCart());
      navigate('/order-confirmation');
    } catch (err) {
      console.error('Failed to create order:', err);
      alert('Ошибка при оформлении заказа. Пожалуйста, попробуйте снова.');
    }
  };

  const subtotal = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const discount = subtotal > 2000 ? 250 : 0;

  const getShippingCost = () => {
    switch (formData.shipping) {
      case 'courier': return 300;
      case 'post': return 150;
      case 'pickup': return 0;
      default: return 300;
    }
  };

  const shippingCost = getShippingCost();
  const total = subtotal - discount + shippingCost;

  const formatPrice = (price) => {
    return price.toLocaleString('ru-RU') + ' ₽';
  };

  return (
    <main className="main">
      <div className="container">
        <div className="checkout-header">
          <h1>Оформление заказа</h1>
          <div className="checkout-progress">
            <div className="progress-step active">
              <span className="step-number">1</span>
              <span className="step-title">Корзина</span>
            </div>
            <div className="progress-step active">
              <span className="step-number">2</span>
              <span className="step-title">Оформление заказа</span>
            </div>
            <div className="progress-step">
              <span className="step-number">3</span>
              <span className="step-title">Оплата</span>
            </div>
            <div className="progress-step">
              <span className="step-number">4</span>
              <span className="step-title">Подтверждение</span>
            </div>
          </div>
        </div>

        <div className="checkout-content">
          <div className="checkout-form">
            <form id="checkoutForm" onSubmit={handleSubmit}>
              <div className="checkout-section">
                <h3>Контактная информация</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="email">Email *</label>
                    <input
                      type="email"
                      id="email"
                      name="email"
                      required
                      placeholder="your@email.com"
                      value={formData.email}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="phone">Телефон *</label>
                    <input
                      type="tel"
                      id="phone"
                      name="phone"
                      required
                      placeholder="+7 (999) 123-45-67"
                      value={formData.phone}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>

              <div className="checkout-section">
                <h3>Адрес доставки</h3>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="firstName">Имя *</label>
                    <input
                      type="text"
                      id="firstName"
                      name="firstName"
                      required
                      placeholder="Иван"
                      value={formData.firstName}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="lastName">Фамилия *</label>
                    <input
                      type="text"
                      id="lastName"
                      name="lastName"
                      required
                      placeholder="Иванов"
                      value={formData.lastName}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group full-width">
                    <label htmlFor="address">Адрес *</label>
                    <input
                      type="text"
                      id="address"
                      name="address"
                      required
                      placeholder="Улица, дом, квартира"
                      value={formData.address}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="city">Город *</label>
                    <input
                      type="text"
                      id="city"
                      name="city"
                      required
                      placeholder="Москва"
                      value={formData.city}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="form-group">
                    <label htmlFor="postalCode">Почтовый индекс *</label>
                    <input
                      type="text"
                      id="postalCode"
                      name="postalCode"
                      required
                      placeholder="123456"
                      value={formData.postalCode}
                      onChange={handleChange}
                    />
                  </div>
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label htmlFor="region">Регион *</label>
                    <select
                      id="region"
                      name="region"
                      required
                      value={formData.region}
                      onChange={handleChange}
                    >
                      <option value="">Выберите регион</option>
                      <option value="moscow">Москва</option>
                      <option value="spb">Санкт-Петербург</option>
                      <option value="other">Другой</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label htmlFor="country">Страна *</label>
                    <select
                      id="country"
                      name="country"
                      required
                      value={formData.country}
                      onChange={handleChange}
                    >
                      <option value="RU">Россия</option>
                      <option value="BY">Беларусь</option>
                      <option value="KZ">Казахстан</option>
                    </select>
                  </div>
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      name="saveAddress"
                      checked={formData.saveAddress}
                      onChange={handleChange}
                    /> Сохранить адрес для будущих заказов
                  </label>
                </div>
              </div>

              <div className="checkout-section">
                <h3>Способ доставки</h3>
                <div className="shipping-options">
                  <label className="shipping-option">
                    <input
                      type="radio"
                      name="shipping"
                      value="courier"
                      checked={formData.shipping === 'courier'}
                      onChange={handleChange}
                    />
                    <div className="option-content">
                      <div className="option-header">
                        <span className="option-title">Курьерская доставка</span>
                        <span className="option-price">300 ₽</span>
                      </div>
                      <span className="option-description">Доставка в течение 1-2 дней в Москве и Санкт-Петербурге</span>
                    </div>
                  </label>
                  <label className="shipping-option">
                    <input
                      type="radio"
                      name="shipping"
                      value="post"
                      checked={formData.shipping === 'post'}
                      onChange={handleChange}
                    />
                    <div className="option-content">
                      <div className="option-header">
                        <span className="option-title">Почта России</span>
                        <span className="option-price">150 ₽</span>
                      </div>
                      <span className="option-description">Доставка в течение 1-3 дней, 300 ₽</span>
                    </div>
                  </label>
                  <label className="shipping-option">
                    <input
                      type="radio"
                      name="shipping"
                      value="pickup"
                      checked={formData.shipping === 'pickup'}
                      onChange={handleChange}
                    />
                    <div className="option-content">
                      <div className="option-header">
                        <span className="option-title">Пункт выдачи</span>
                        <span className="option-price">Бесплатно</span>
                      </div>
                      <span className="option-description">Москва, ул. Промышленная, 15</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="checkout-section">
                <h3>Способ оплаты</h3>
                <div className="payment-options">
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="payment"
                      value="card"
                      checked={formData.payment === 'card'}
                      onChange={handleChange}
                    />
                    <div className="option-content">
                      <div className="option-header">
                        <span className="option-title">Банковская карта</span>
                        <div className="payment-icons">
                          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/5/5e/Visa_Inc._logo.svg/200px-Visa_Inc._logo.svg.png" alt="Visa" style={{ height: '20px' }} />
                          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Mastercard-logo.svg/200px-Mastercard-logo.svg.png" alt="Mastercard" style={{ height: '20px' }} />
                          <img src="https://upload.wikimedia.org/wikipedia/commons/thumb/8/86/Mir_2021.svg/200px-Mir_2021.svg.png" alt="Mir" style={{ height: '20px' }} />
                        </div>
                      </div>
                      <span className="option-description">Оплата банковской картой онлайн</span>
                    </div>
                  </label>
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="payment"
                      value="cash"
                      checked={formData.payment === 'cash'}
                      onChange={handleChange}
                    />
                    <div className="option-content">
                      <div className="option-header">
                        <span className="option-title">Наличными при получении</span>
                        <span className="option-price">+50 ₽</span>
                      </div>
                      <span className="option-description">Оплата при получении заказа</span>
                    </div>
                  </label>
                  <label className="payment-option">
                    <input
                      type="radio"
                      name="payment"
                      value="transfer"
                      checked={formData.payment === 'transfer'}
                      onChange={handleChange}
                    />
                    <div className="option-content">
                      <div className="option-header">
                        <span className="option-title">Банковский перевод</span>
                        <span className="option-price">Бесплатно</span>
                      </div>
                      <span className="option-description">Бесплатно, забор из нашего магазина</span>
                    </div>
                  </label>
                </div>
              </div>

              <div className="checkout-section">
                <h3>Ваш заказ</h3>
                <div className="form-group">
                  <textarea
                    id="orderNotes"
                    name="orderNotes"
                    rows="4"
                    placeholder="Дополнительные комментарии (необязательно)"
                    value={formData.orderNotes}
                    onChange={handleChange}
                  ></textarea>
                </div>
              </div>

              <div className="checkout-actions">
                <Link to="/cart" className="btn btn-outline">Назад в корзину</Link>
                <button type="submit" className="btn btn-primary btn-full btn-large">Оформить заказ</button>
              </div>
            </form>
          </div>

          <div className="checkout-sidebar">
            <div className="order-summary">
              <h3>Сумма заказа</h3>
              <div className="order-items">
                {cartItems.map(item => (
                  <div className="order-item" key={item.id}>
                    <div className="item-info">
                      <span className="item-name">{item.name} x{item.quantity}</span>
                      <span className="item-quantity">x{item.quantity}</span>
                    </div>
                    <span className="item-price">{formatPrice(item.price * item.quantity)}</span>
                  </div>
                ))}
              </div>
              <div className="summary-divider"></div>
              <div className="summary-row">
                <span>Сумма:</span>
                <span>{formatPrice(subtotal)}</span>
              </div>
              <div className="summary-row">
                <span>Скидка:</span>
                <span className="discount">-{formatPrice(discount)}</span>
              </div>
              <div className="summary-row">
                <span>Доставка:</span>
                <span>{formatPrice(shippingCost)}</span>
              </div>
              <div className="summary-divider"></div>
              <div className="summary-row total">
                <span>Итого:</span>
                <span className="total-amount">{formatPrice(total)}</span>
              </div>
            </div>

            <div className="promo-code-section">
              <h4>Промокод</h4>
              <div className="promo-input">
                <input type="text" placeholder="Введите промокод" />
                <button className="btn btn-secondary">Применить</button>
              </div>
            </div>

            <div className="security-info">
              <h4>Безопасное оформление</h4>
              <div className="security-features">
                <div className="security-item">
                  <img src="https://images.unsplash.com/photo-1562663474-6cbb3eaa4d14?w=20&h=20&fit=crop" alt="SSL" />
                  <span>SSL шифрование</span>
                </div>
                <div className="security-item">
                  <img src="https://images.unsplash.com/photo-1524484485831-a92ffc0de03f?w=20&h=20&fit=crop" alt="PCI" />
                  <span>PCI сертификация</span>
                </div>
                <div className="security-item">
                  <img src="https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=20&h=20&fit=crop" alt="Support" />
                  <span>Поддержка 24/7</span>
                </div>
              </div>
            </div>

            <div className="help-section">
              <h4>Нужна помощь?</h4>
              <p>Есть вопросы по заказу? Свяжитесь с нашей службой поддержки:</p>
              <div className="contact-info">
                <p><strong>Телефон:</strong> 8 (800) 123-45-67</p>
                <p><strong>Email:</strong> info@lightfactory.ru</p>
                <p><strong>Hours:</strong> 9:00 - 18:00 (Mon-Fri)</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Checkout;
