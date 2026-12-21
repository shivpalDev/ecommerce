import { Link } from 'react-router-dom';
import { Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWishlist } from '../context/WishlistContext';
import { useCart } from '../context/CartContext';
import { formatPaise } from '../utils/format';

export default function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const { items, toggleWishlist } = useWishlist();
  const { addItem, busy } = useCart();

  if (!isAuthenticated) {
    return (
      <main className="container page-section empty-state">
        <h2>Sign in to view your wishlist</h2>
        <Link to="/login" className="btn btn-primary">
          Sign In
        </Link>
      </main>
    );
  }

  const handleMoveToBag = async (productId) => {
    const ok = await addItem(productId, 1);
    if (ok) {
      await toggleWishlist(productId);
    }
  };

  return (
    <main className="container page-section">
      <h1 className="page-title">Saved Wishlist</h1>
      <p className="page-subtitle">Pieces you have bookmarked for later.</p>

      {items.length === 0 ? (
        <div className="card empty-state">
          <Heart size={40} style={{ opacity: 0.45, marginBottom: 10 }} />
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart icon on any product to save it here.</p>
          <Link to="/" className="btn btn-primary">
            Explore Storefront
          </Link>
        </div>
      ) : (
        <div className="product-grid">
          {items.map(({ id, product }) => (
            <article key={id} className="product-card">
              <Link to={`/products/${product.id}`} className="product-img-wrap">
                {product.imageUrl ? (
                  <img src={product.imageUrl} alt={product.name} className="product-img" />
                ) : (
                  <div className="product-placeholder">No Image</div>
                )}
              </Link>
              <div className="product-body">
                <span className="category-tag">{product.category}</span>
                <Link to={`/products/${product.id}`}>
                  <h3 className="product-title">{product.name}</h3>
                </Link>
                <div className="product-footer">
                  <span className="price">{formatPaise(product.price)}</span>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="btn btn-primary btn-sm"
                      disabled={product.stock <= 0 || busy}
                      onClick={() => handleMoveToBag(product.id)}
                    >
                      <ShoppingBag size={14} /> Move to Bag
                    </button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => toggleWishlist(product.id)}
                      title="Remove"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
