import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { fetchOrders, selectAllOrders, selectOrdersLoading } from '../../store/slices/ordersSlice';

const statusLabels = {
  created: 'Создан',
  processing: 'В обработке',
  shipped: 'Отправлен',
  delivered: 'Доставлен',
  cancelled: 'Отменен'
};

const statusColors = {
  created: { bg: '#e3f2fd', color: '#1976d2' },
  processing: { bg: '#fff3e0', color: '#f57c00' },
  shipped: { bg: '#f3e5f5', color: '#7b1fa2' },
  delivered: { bg: '#e8f5e9', color: '#2e7d32' },
  cancelled: { bg: '#ffebee', color: '#c62828' }
};

function Orders() {
  const dispatch = useDispatch();
  const orders = useSelector(selectAllOrders);
  const isLoading = useSelector(selectOrdersLoading);

  useEffect(() => {
    dispatch(fetchOrders());
  }, [dispatch]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const response = await fetch(`http://localhost:3002/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (response.ok) {
        dispatch(fetchOrders());
      }
    } catch (error) {
      console.error('Failed to update status:', error);
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Неизвестно';
    return new Date(dateString).toLocaleString('ru-RU');
  };

  const formatPrice = (price) => {
    return price?.toLocaleString('ru-RU') + ' ₽';
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>Управление заказами</h1>
        <button
          onClick={() => dispatch(fetchOrders())}
          style={{
            padding: '10px 20px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer'
          }}
        >
          Обновить
        </button>
      </div>

      {isLoading && <p>Загрузка...</p>}

      <div style={{ background: 'white', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fa' }}>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>№ Заказа</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Клиент</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Товары</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Сумма</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Статус</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Дата</th>
            </tr>
          </thead>
          <tbody>
            {orders.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: '40px', textAlign: 'center', color: '#999' }}>
                  Нет заказов
                </td>
              </tr>
            ) : (
              orders.map(order => (
                <tr key={order.id}>
                  <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                    <div style={{ fontWeight: '500' }}>#{order.orderNumber || order.id}</div>
                  </td>
                  <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                    <div>{order.customer?.firstName} {order.customer?.lastName}</div>
                    <div style={{ fontSize: '12px', color: '#666' }}>{order.customer?.phone}</div>
                    <div style={{ fontSize: '12px', color: '#999' }}>{order.customer?.email}</div>
                  </td>
                  <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                    {order.items?.map((item, idx) => (
                      <div key={idx} style={{ fontSize: '13px', marginBottom: '3px' }}>
                        {item.name} x{item.quantity}
                      </div>
                    ))}
                  </td>
                  <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0', fontWeight: '500' }}>
                    {formatPrice(order.totals?.total)}
                  </td>
                  <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                    <select
                      value={order.status || 'created'}
                      onChange={(e) => handleStatusChange(order.id, e.target.value)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: '12px',
                        border: 'none',
                        fontSize: '13px',
                        fontWeight: '500',
                        cursor: 'pointer',
                        background: statusColors[order.status || 'created'].bg,
                        color: statusColors[order.status || 'created'].color
                      }}
                    >
                      {Object.entries(statusLabels).map(([key, label]) => (
                        <option key={key} value={key}>{label}</option>
                      ))}
                    </select>
                  </td>
                  <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0', fontSize: '13px', color: '#666' }}>
                    {formatDate(order.createdAt)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Orders;
