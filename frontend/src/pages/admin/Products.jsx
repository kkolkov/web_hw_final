import { useState, useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { selectAllProducts, setProducts } from '../../store/slices/productsSlice';

function Products() {
  const dispatch = useDispatch();
  const products = useSelector(selectAllProducts);
  const [editingProduct, setEditingProduct] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    price: '',
    oldPrice: '',
    description: '',
    category: 'LED лампы',
    sku: '',
    stockCount: '',
    badge: '',
    specs: { wattage: '', base: '', temperature: '' }
  });

  useEffect(() => {
    if (editingProduct) {
      setFormData({
        name: editingProduct.name || '',
        price: editingProduct.price || '',
        oldPrice: editingProduct.oldPrice || '',
        description: editingProduct.description || '',
        category: editingProduct.category || 'LED лампы',
        sku: editingProduct.sku || '',
        stockCount: editingProduct.stockCount || '',
        badge: editingProduct.badge || '',
        specs: editingProduct.specs || { wattage: '', base: '', temperature: '' }
      });
    }
  }, [editingProduct]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name.startsWith('specs.')) {
      const specName = name.split('.')[1];
      setFormData(prev => ({
        ...prev,
        specs: { ...prev.specs, [specName]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newProduct = {
      id: editingProduct ? editingProduct.id : Date.now(),
      ...formData,
      price: Number(formData.price),
      oldPrice: formData.oldPrice ? Number(formData.oldPrice) : null,
      stockCount: Number(formData.stockCount),
      image: editingProduct?.image || 'https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=500&h=500&fit=crop',
      images: editingProduct?.images || ['https://images.unsplash.com/photo-1534349762230-e0cadf78f5da?w=500&h=500&fit=crop'],
      rating: editingProduct?.rating || 4.0,
      reviews: editingProduct?.reviews || 0,
      inStock: Number(formData.stockCount) > 0
    };

    if (editingProduct) {
      const updated = products.map(p => p.id === editingProduct.id ? newProduct : p);
      dispatch(setProducts(updated));
    } else {
      dispatch(setProducts([...products, newProduct]));
    }

    resetForm();
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setShowForm(true);
  };

  const handleDelete = (id) => {
    if (confirm('Удалить этот товар?')) {
      dispatch(setProducts(products.filter(p => p.id !== id)));
    }
  };

  const resetForm = () => {
    setFormData({
      name: '', price: '', oldPrice: '', description: '',
      category: 'LED лампы', sku: '', stockCount: '', badge: '',
      specs: { wattage: '', base: '', temperature: '' }
    });
    setEditingProduct(null);
    setShowForm(false);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
        <h1 style={{ margin: 0 }}>Управление товарами</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          style={{
            padding: '12px 24px',
            background: '#667eea',
            color: 'white',
            border: 'none',
            borderRadius: '5px',
            cursor: 'pointer',
            fontWeight: '500'
          }}
        >
          {showForm ? 'Отмена' : '+ Добавить товар'}
        </button>
      </div>

      {showForm && (
        <div style={{ background: 'white', padding: '25px', borderRadius: '8px', marginBottom: '30px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)' }}>
          <h3 style={{ marginTop: 0 }}>{editingProduct ? 'Редактировать товар' : 'Новый товар'}</h3>
          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '15px', marginBottom: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Название</label>
                <input name="name" value={formData.name} onChange={handleChange} required style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Цена</label>
                <input name="price" type="number" value={formData.price} onChange={handleChange} required style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Старая цена</label>
                <input name="oldPrice" type="number" value={formData.oldPrice} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Категория</label>
                <select name="category" value={formData.category} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                  <option>LED лампы</option>
                  <option>Галогенные лампы</option>
                  <option>Энергосберегающие</option>
                  <option>Умные лампы</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Артикул</label>
                <input name="sku" value={formData.sku} onChange={handleChange} required style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Количество на складе</label>
                <input name="stockCount" type="number" value={formData.stockCount} onChange={handleChange} required style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Бейдж</label>
                <select name="badge" value={formData.badge} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }}>
                  <option value="">Нет</option>
                  <option>Новинка</option>
                  <option>Акция</option>
                  <option>Популярно</option>
                </select>
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Мощность</label>
                <input name="specs.wattage" value={formData.specs.wattage} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Цоколь</label>
                <input name="specs.base" value={formData.specs.base} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Температура</label>
                <input name="specs.temperature" value={formData.specs.temperature} onChange={handleChange} style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
              </div>
            </div>
            <div style={{ marginBottom: '15px' }}>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>Описание</label>
              <textarea name="description" value={formData.description} onChange={handleChange} rows="3" style={{ width: '100%', padding: '10px', border: '1px solid #ddd', borderRadius: '4px' }} />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button type="submit" style={{ padding: '12px 24px', background: '#667eea', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer', fontWeight: '500' }}>
                {editingProduct ? 'Сохранить' : 'Создать'}
              </button>
              <button type="button" onClick={resetForm} style={{ padding: '12px 24px', background: '#f5f5f5', border: '1px solid #ddd', borderRadius: '5px', cursor: 'pointer' }}>
                Отмена
              </button>
            </div>
          </form>
        </div>
      )}

      <div style={{ background: 'white', borderRadius: '8px', boxShadow: '0 2px 8px rgba(0,0,0,0.1)', overflow: 'hidden' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: '#f8f9fa' }}>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Товар</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Цена</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Категория</th>
              <th style={{ padding: '15px', textAlign: 'left', borderBottom: '1px solid #e0e0e0' }}>Наличие</th>
              <th style={{ padding: '15px', textAlign: 'right', borderBottom: '1px solid #e0e0e0' }}>Действия</th>
            </tr>
          </thead>
          <tbody>
            {products.map(product => (
              <tr key={product.id}>
                <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                    <img src={product.image} alt={product.name} style={{ width: '50px', height: '50px', objectFit: 'cover', borderRadius: '4px' }} />
                    <div>
                      <div style={{ fontWeight: '500' }}>{product.name}</div>
                      <div style={{ fontSize: '12px', color: '#999' }}>{product.sku}</div>
                    </div>
                  </div>
                </td>
                <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                  <div style={{ fontWeight: '500' }}>{product.price.toLocaleString('ru-RU')} ₽</div>
                  {product.oldPrice && <div style={{ fontSize: '12px', color: '#999', textDecoration: 'line-through' }}>{product.oldPrice.toLocaleString('ru-RU')} ₽</div>}
                </td>
                <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                  <span style={{ padding: '4px 12px', background: '#e3f2fd', borderRadius: '12px', fontSize: '13px' }}>{product.category}</span>
                </td>
                <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0' }}>
                  <span style={{
                    padding: '4px 12px',
                    borderRadius: '12px',
                    fontSize: '13px',
                    background: product.inStock ? '#e8f5e9' : '#ffebee',
                    color: product.inStock ? '#2e7d32' : '#c62828'
                  }}>
                    {product.inStock ? `${product.stockCount} шт.` : 'Нет в наличии'}
                  </span>
                </td>
                <td style={{ padding: '15px', borderBottom: '1px solid #e0e0e0', textAlign: 'right' }}>
                  <button onClick={() => handleEdit(product)} style={{ marginRight: '10px', padding: '8px 16px', background: '#e3f2fd', border: 'none', borderRadius: '4px', cursor: 'pointer', color: '#1976d2' }}>
                    Редактировать
                  </button>
                  <button onClick={() => handleDelete(product.id)} style={{ padding: '8px 16px', background: '#ffebee', border: 'none', borderRadius: '4px', cursor: 'pointer', color: '#c62828' }}>
                    Удалить
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default Products;
