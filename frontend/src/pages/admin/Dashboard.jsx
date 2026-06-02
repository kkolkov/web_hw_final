import { useSelector } from 'react-redux';
import { selectAllProducts } from '../../store/slices/productsSlice';
import { selectAllOrders } from '../../store/slices/ordersSlice';

function Dashboard() {
  const products = useSelector(selectAllProducts);
  const orders = useSelector(selectAllOrders);

  const totalProducts = products.length;
  const totalOrders = orders.length;
  const totalRevenue = orders.reduce((sum, order) => sum + (order.totals?.total || 0), 0);
  const lowStockProducts = products.filter(p => p.stockCount < 10);

  const statCard = (title, value, color) => (
    <div style={{
      background: 'white',
      padding: '25px',
      borderRadius: '8px',
      boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
      borderLeft: `4px solid ${color}`
    }}>
      <div style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>{title}</div>
      <div style={{ fontSize: '28px', fontWeight: 'bold', color: '#333' }}>{value}</div>
    </div>
  );

  return (
    <div>
      <h1 style={{ marginBottom: '30px' }}>Обзор</h1>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '20px',
        marginBottom: '40px'
      }}>
        {statCard('Товаров', totalProducts, '#667eea')}
        {statCard('Заказов', totalOrders, '#764ba2')}
        {statCard('Выручка', totalRevenue.toLocaleString('ru-RU') + ' ₽', '#f093fb')}
        {statCard('Заканчивается', lowStockProducts.length, '#f5576c')}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
        <div style={{ background: 'white', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Последние заказы</h3>
          {orders.slice(0, 5).map(order => (
            <div key={order.id} style={{ padding: '15px 0', borderBottom: '1px solid #eee' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontWeight: '500' }}>Заказ #{order.orderNumber || order.id}</span>
                <span style={{ color: '#667eea', fontWeight: '500' }}>
                  {(order.totals?.total || 0).toLocaleString('ru-RU')} ₽
                </span>
              </div>
              <div style={{ fontSize: '13px', color: '#999' }}>
                {order.customer?.firstName} {order.customer?.lastName}
              </div>
            </div>
          ))}
          {orders.length === 0 && <p style={{ color: '#999' }}>Нет заказов</p>}
        </div>

        <div style={{ background: 'white', padding: '25px', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0, marginBottom: '20px' }}>Товары с низким запасом</h3>
          {lowStockProducts.slice(0, 5).map(product => (
            <div key={product.id} style={{ padding: '15px 0', borderBottom: '1px solid #eee' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '5px' }}>
                <span style={{ fontWeight: '500' }}>{product.name}</span>
                <span style={{ color: '#f5576c', fontWeight: '500' }}>{product.stockCount} шт.</span>
              </div>
              <div style={{ fontSize: '13px', color: '#999' }}>{product.sku}</div>
            </div>
          ))}
          {lowStockProducts.length === 0 && <p style={{ color: '#999' }}>Все товары в наличии</p>}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
