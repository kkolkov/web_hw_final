import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { addToCart } from '../store/slices/cartSlice';

function ProductCard({ product, showSpecs = false }) {
  const dispatch = useDispatch();

  const formatPrice = (price) => {
    return price.toLocaleString('ru-RU') + ' ₽';
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    dispatch(addToCart({ product, quantity: 1 }));
    alert(`${product.name} добавлен в корзину`);
  };

  return (
    <div className="product-card">
      <div className="product-image">
        <Link to={`/product/${product.id}`}>
          <img src={product.image} alt={product.name} />
        </Link>
        {product.badge && <span className="product-badge">{product.badge}</span>}
        {showSpecs && (
          <div className="product-actions" style={{ opacity: 0 }}>
            <button className="action-btn">Быстрый просмотр</button>
            <button className="action-btn">В избранное</button>
          </div>
        )}
      </div>
      <div className="product-info">
        <h3>
          <Link to={`/product/${product.id}`} style={{ color: '#333', textDecoration: 'none' }}>
            {product.name}
          </Link>
        </h3>
        {showSpecs && product.description && (
          <p className="product-description">{product.description}</p>
        )}
        {showSpecs && product.specs && (
          <div className="product-specs">
            <span>{product.specs.wattage}</span>
            <span>{product.specs.base}</span>
            <span>{product.specs.temperature}</span>
          </div>
        )}
        {showSpecs && product.sku && (
          <p className="product-sku">Артикул: {product.sku}</p>
        )}
        <p className="product-price">
          {product.oldPrice && (
            <>
              <span className="old-price">{formatPrice(product.oldPrice)}</span>
              <br />
              <span className="new-price">{formatPrice(product.price)}</span>
            </>
          )}
          {!product.oldPrice && formatPrice(product.price)}
        </p>
        <button className="btn btn-secondary" onClick={handleAddToCart}>В корзину</button>
      </div>
    </div>
  );
}

export default ProductCard;
