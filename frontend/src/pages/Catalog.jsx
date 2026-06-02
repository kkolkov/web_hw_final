import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import ProductCard from '../components/ProductCard';
import { categories } from '../data/products';
import {
  fetchProducts,
  selectAllProducts,
  selectProductsLoading,
  selectProductsError
} from '../store/slices/productsSlice';

function Catalog() {
  const dispatch = useDispatch();
  const products = useSelector(selectAllProducts);
  const isLoading = useSelector(selectProductsLoading);
  const error = useSelector(selectProductsError);

  useEffect(() => {
    dispatch(fetchProducts());
  }, [dispatch]);
  return (
    <main className="main">
      <div className="container">
        <div className="catalog-header">
          <h1>Каталог товаров</h1>
          <div className="catalog-breadcrumb">
            <Link to="/">Главная</Link> / <span>Каталог</span>
          </div>
        </div>

        <div className="catalog-content">
          <aside className="catalog-filters">
            <div className="filter-section">
              <h3>Категории</h3>
              <ul className="filter-list">
                {categories.map(cat => (
                  <li key={cat.id}>
                    <label>
                      <input type="checkbox" checked={cat.id === 'led'} readOnly />
                      {cat.name} ({cat.count})
                    </label>
                  </li>
                ))}
              </ul>
            </div>

            <div className="filter-section">
              <h3>Цена</h3>
              <div className="price-filter">
                <input type="number" placeholder="От" defaultValue="0" />
                <span>-</span>
                <input type="number" placeholder="До" defaultValue="5000" />
                <button className="btn btn-secondary btn-full">Применить фильтры</button>
              </div>
            </div>

            <div className="filter-section">
              <h3>Мощность</h3>
              <ul className="filter-list">
                <li><label><input type="checkbox" /> До 25W</label></li>
                <li><label><input type="checkbox" /> 25-50W</label></li>
                <li><label><input type="checkbox" /> 50-100W</label></li>
                <li><label><input type="checkbox" /> Более 100W</label></li>
              </ul>
            </div>

            <div className="filter-section">
              <h3>Тип цоколя</h3>
              <ul className="filter-list">
                <li><label><input type="checkbox" /> E27</label></li>
                <li><label><input type="checkbox" /> E14</label></li>
                <li><label><input type="checkbox" /> GU10</label></li>
                <li><label><input type="checkbox" /> MR16</label></li>
              </ul>
            </div>

            <div className="filter-section">
              <h3>Цветовая температура</h3>
              <ul className="filter-list">
                <li><label><input type="checkbox" /> Теплый (2700K)</label></li>
                <li><label><input type="checkbox" /> Нейтральный (4000K)</label></li>
                <li><label><input type="checkbox" /> Холодный (6500K)</label></li>
              </ul>
            </div>

            <button className="btn btn-outline btn-full">Сбросить</button>
          </aside>

          <div className="catalog-main">
            <div className="catalog-toolbar">
              <div className="view-options">
                <button className="view-btn active">Сетка</button>
                <button className="view-btn">Список</button>
              </div>
              <div className="sort-options">
                <select defaultValue="popular">
                  <option value="popular">Популярность</option>
                  <option value="price-asc">Цена: по возрастанию</option>
                  <option value="price-desc">Цена: по убыванию</option>
                  <option value="new">Новинки</option>
                </select>
              </div>
              <div className="results-count">
                <p>Показано {products.length} из {products.length} товаров</p>
              </div>
            </div>

            {isLoading && (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <p>Загрузка товаров...</p>
              </div>
            )}

            {error && (
              <div style={{ textAlign: 'center', padding: '40px', color: '#e74c3c' }}>
                <p>Ошибка загрузки товаров. Используются локальные данные.</p>
              </div>
            )}

            <div className="products-grid">
              {products.map(product => (
                <ProductCard key={product.id} product={product} showSpecs={true} />
              ))}
            </div>

            <div className="pagination">
              <button className="pagination-btn prev" disabled>Назад</button>
              <button className="pagination-btn active">1</button>
              <button className="pagination-btn">2</button>
              <button className="pagination-btn">3</button>
              <button className="pagination-btn">...</button>
              <button className="pagination-btn">10</button>
              <button className="pagination-btn next">Вперед</button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default Catalog;
