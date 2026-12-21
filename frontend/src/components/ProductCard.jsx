import { Link } from 'react-router-dom';
import { Package, Plus, Heart } from 'lucide-react';
import { formatPaise } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

export default function ProductCard({ product }) {
  const { addItem, busy } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const outOfStock = product.stock <= 0;
  const saved = isWishlisted(product.id);

  return (
    <article className="product-card">
      <div className="product-img-wrap">
        <Link to={`/products/${product.id}`} style={{ display: 'block', width: '100%', height: '100%' }}>
          {product.imageUrl ? (
            <img src={product.imageUrl} alt={product.name} className="product-img" loading="lazy" />
          ) : (
            <div className="product-placeholder">
              <Package size={36} strokeWidth={1.4} />
            </div>
          )}
        </Link>
        <button
          type="button"
          className="icon-btn"
          onClick={() => toggleWishlist(product.id)}
          aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          title={saved ? 'Remove from wishlist' : 'Save to wishlist'}
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            width: 34,
            height: 34,
            background: 'rgba(255,255,255,0.92)',
            color: saved ? '#b91c1c' : '#57534e',
          }}
        >
          <Heart size={16} fill={saved ? '#b91c1c' : 'none'} />
        </button>
      </div>

      <div className="product-body">
        <div className="product-meta">
          <span className="category-tag">{product.category}</span>
          {outOfStock ? (
            <span className="badge badge-danger">Out of stock</span>
          ) : product.stock <= 5 ? (
            <span className="badge badge-warning">Only {product.stock} left</span>
          ) : (
            <span className="badge badge-success">In stock</span>
          )}
        </div>

        <Link to={`/products/${product.id}`}>
          <h3 className="product-title">{product.name}</h3>
        </Link>

        <p className="product-desc">{product.description}</p>

        <div className="product-footer">
          <span className="price">{formatPaise(product.price)}</span>
          <button
            className="btn btn-primary btn-sm"
            disabled={outOfStock || busy}
            onClick={() => addItem(product.id, 1)}
          >
            <Plus size={15} />
            {outOfStock ? 'Sold Out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
}
