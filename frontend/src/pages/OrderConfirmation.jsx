import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { selectLastOrderNumber } from '../store/slices/ordersSlice';

function OrderConfirmation() {
  const savedOrderNumber = useSelector(selectLastOrderNumber);
  const orderNumber = savedOrderNumber || Math.floor(100000 + Math.random() * 900000);

  return (
    <main className="main">
      <div className="container">
        <div style={{ textAlign: 'center', padding: '80px 0' }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: '#4CAF50',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 30px'
          }}>
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12"></polyline>
            </svg>
          </div>
          <h1 style={{ fontSize: '36px', marginBottom: '20px' }}>Заказ успешно оформлен!</h1>
          <p style={{ fontSize: '18px', color: '#666', marginBottom: '30px' }}>
            Номер вашего заказа: <strong>#{orderNumber}</strong>
          </p>
          <p style={{ fontSize: '16px', color: '#666', marginBottom: '40px', maxWidth: '600px', margin: '0 auto 40px' }}>
            Мы отправили подтверждение на ваш email. Наш менеджер свяжется с вами в ближайшее время для уточнения деталей доставки.
          </p>
          <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
            <Link to="/catalog" className="btn btn-outline">Продолжить покупки</Link>
            <Link to="/" className="btn btn-primary">На главную</Link>
          </div>
        </div>

        <div className="checkout-progress" style={{ marginTop: '60px' }}>
          <div className="progress-step active">
            <span className="step-number">1</span>
            <span className="step-title">Корзина</span>
          </div>
          <div className="progress-step active">
            <span className="step-number">2</span>
            <span className="step-title">Оформление заказа</span>
          </div>
          <div className="progress-step active">
            <span className="step-number">3</span>
            <span className="step-title">Оплата</span>
          </div>
          <div className="progress-step active">
            <span className="step-number" style={{ background: '#4CAF50' }}>✓</span>
            <span className="step-title">Подтверждение</span>
          </div>
        </div>
      </div>
    </main>
  );
}

export default OrderConfirmation;
