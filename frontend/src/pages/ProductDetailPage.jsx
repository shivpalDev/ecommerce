import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Heart, Package, ShoppingBag, Star, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { formatDate, formatPaise } from '../utils/format';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export default function ProductDetailPage() {
  const { id } = useParams();
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { addItem, busy } = useCart();
  const { isWishlisted, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [reviews, setReviews] = useState([]);
  const [summary, setSummary] = useState({ averageRating: 0, totalReviews: 0 });
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReviews = async () => {
    try {
      const res = await apiRequest(`/api/products/${id}/reviews`);
      setReviews(res.data.reviews);
      setSummary(res.data.summary);
    } catch {
      // Ignore review fetch error if product missing
    }
  };

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const res = await apiRequest(`/api/products/${id}`);
        if (active) {
          setProduct(res.data.product);
          await loadReviews();
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [id]);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setSubmittingReview(true);
    try {
      await apiRequest(`/api/products/${id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating: Number(rating), comment }),
      });
      setComment('');
      showToast('Review saved!', 'success');
      await loadReviews();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    try {
      await apiRequest(`/api/products/${id}/reviews/${reviewId}`, { method: 'DELETE' });
      showToast('Review deleted', 'info');
      await loadReviews();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  if (loading) return <div className="container page-section empty-state">Loading product...</div>;
  if (error || !product) {
    return (
      <div className="container page-section empty-state">
        <h2>{error || 'Product not found'}</h2>
        <Link to="/" className="btn btn-secondary">
          <ArrowLeft size={16} /> Back to Shop
        </Link>
      </div>
    );
  }

  const outOfStock = product.stock <= 0;
  const saved = isWishlisted(product.id);

  return (
    <main className="container page-section">
      <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 20 }}>
        <ArrowLeft size={16} /> Back to Shop
      </Link>

      <div className="split-grid">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {product.imageUrl ? (
            <img
              src={product.imageUrl}
              alt={product.name}
              style={{ width: '100%', maxHeight: 480, objectFit: 'cover', display: 'block' }}
            />
          ) : (
            <div className="product-placeholder" style={{ height: 380 }}>
              <Package size={56} strokeWidth={1.3} />
            </div>
          )}
        </div>

        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span className="category-tag">{product.category}</span>
            {summary.totalReviews > 0 && (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: '0.88rem', fontWeight: 600 }}>
                <Star size={15} fill="#eab308" color="#eab308" />
                {summary.averageRating} ({summary.totalReviews})
              </span>
            )}
          </div>

          <h1 className="page-title" style={{ marginTop: 8 }}>
            {product.name}
          </h1>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, margin: '12px 0 20px' }}>
            <span style={{ fontSize: '1.65rem', fontWeight: 700 }}>{formatPaise(product.price)}</span>
            {outOfStock ? (
              <span className="badge badge-danger">Out of stock</span>
            ) : (
              <span className="badge badge-success">{product.stock} available</span>
            )}
          </div>

          <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>{product.description}</p>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div className="qty-control">
              <button
                className="qty-btn"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                -
              </button>
              <span className="qty-val">{quantity}</span>
              <button
                className="qty-btn"
                disabled={quantity >= product.stock}
                onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
              >
                +
              </button>
            </div>

            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              disabled={outOfStock || busy}
              onClick={() => addItem(product.id, quantity)}
            >
              <ShoppingBag size={17} />
              {outOfStock ? 'Out of Stock' : 'Add to Bag'}
            </button>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => toggleWishlist(product.id)}
              title={saved ? 'Remove from Wishlist' : 'Save to Wishlist'}
            >
              <Heart size={17} fill={saved ? '#b91c1c' : 'none'} color={saved ? '#b91c1c' : 'currentColor'} />
            </button>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section style={{ marginTop: 48 }}>
        <div className="split-grid">
          <div className="card">
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>
              Customer Reviews ({summary.totalReviews})
            </h2>
            {reviews.length === 0 ? (
              <p style={{ color: 'var(--text-muted)' }}>No reviews yet. Verified buyers can leave the first review!</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {reviews.map((rev) => (
                  <div
                    key={rev.id}
                    style={{ paddingBottom: 14, borderBottom: '1px solid var(--border)' }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <strong>{rev.user?.name || 'Customer'}</strong>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontWeight: 600 }}>
                          <Star size={14} fill="#eab308" color="#eab308" /> {rev.rating}/5
                        </span>
                        {(user?.id === rev.userId || isAdmin) && (
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ padding: 4 }}
                            onClick={() => handleDeleteReview(rev.id)}
                            title="Delete review"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                    <p style={{ margin: '6px 0 4px', fontSize: '0.94rem' }}>{rev.comment}</p>
                    <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {formatDate(rev.createdAt)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card">
            <h3 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>Write a Review</h3>
            {!isAuthenticated ? (
              <p style={{ color: 'var(--text-muted)' }}>
                <Link to="/login" style={{ color: 'var(--accent)', fontWeight: 600 }}>
                  Sign in
                </Link>{' '}
                to review products you have purchased.
              </p>
            ) : (
              <form onSubmit={handleSubmitReview}>
                <div className="form-group">
                  <label className="form-label">Rating</label>
                  <select
                    className="form-select"
                    value={rating}
                    onChange={(e) => setRating(e.target.value)}
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Very Good</option>
                    <option value={3}>3 — Good</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Your Review</label>
                  <textarea
                    className="form-textarea"
                    rows={3}
                    required
                    minLength={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your experience with this product..."
                  />
                </div>
                <button type="submit" className="btn btn-primary" disabled={submittingReview}>
                  {submittingReview ? 'Submitting...' : 'Submit Review'}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
