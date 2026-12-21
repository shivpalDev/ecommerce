import { useNavigate } from 'react-router-dom';
import { X, Trash2, ShoppingBag, ArrowRight } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { formatPaise } from '../utils/format';

export default function CartDrawer() {
  const { cart, busy, drawerOpen, setDrawerOpen, updateQuantity, removeItem, clearCart } =
    useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  if (!drawerOpen) return null;

  const handleCheckout = () => {
    setDrawerOpen(false);
    navigate('/checkout');
  };

  return (
    <div className="drawer-backdrop" onClick={() => setDrawerOpen(false)}>
      <aside className="drawer" onClick={(e) => e.stopPropagation()}>
        <div className="drawer-header">
          <h2>Your Bag ({cart.totalItems || 0})</h2>
          <button
            className="icon-btn"
            onClick={() => setDrawerOpen(false)}
            aria-label="Close cart"
          >
            <X size={18} />
          </button>
        </div>

        <div className="drawer-body">
          {!isAuthenticated ? (
            <div className="empty-state">
              <ShoppingBag size={36} style={{ marginBottom: 12, opacity: 0.5 }} />
              <p>Sign in to view and manage your shopping bag.</p>
              <button
                className="btn btn-primary"
                onClick={() => {
                  setDrawerOpen(false);
                  navigate('/login');
                }}
              >
                Sign In
              </button>
            </div>
          ) : cart.items.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={36} style={{ marginBottom: 12, opacity: 0.5 }} />
              <p>Your bag is currently empty.</p>
              <button className="btn btn-secondary" onClick={() => setDrawerOpen(false)}>
                Explore Products
              </button>
            </div>
          ) : (
            cart.items.map((item) => (
              <div key={item.id} className="cart-item">
                {item.product?.imageUrl ? (
                  <img
                    src={item.product.imageUrl}
                    alt={item.product.name}
                    className="cart-item-img"
                  />
                ) : (
                  <div
                    className="cart-item-img"
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#78716c',
                      fontSize: '0.75rem',
                    }}
                  >
                    No Image
                  </div>
                )}

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      gap: 8,
                      alignItems: 'start',
                    }}
                  >
                    <strong style={{ fontSize: '0.95rem' }}>{item.product?.name}</strong>
                    <button
                      className="btn btn-ghost btn-sm"
                      style={{ padding: 4 }}
                      onClick={() => removeItem(item.productId)}
                      disabled={busy}
                      title="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  <div style={{ color: 'var(--text-muted)', fontSize: '0.86rem', margin: '4px 0 10px' }}>
                    {formatPaise(item.product?.price)} each
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div className="qty-control">
                      <button
                        className="qty-btn"
                        disabled={busy || item.quantity <= 1}
                        onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                      >
                        -
                      </button>
                      <span className="qty-val">{item.quantity}</span>
                      <button
                        className="qty-btn"
                        disabled={busy || item.quantity >= (item.product?.stock ?? 100)}
                        onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                      >
                        +
                      </button>
                    </div>
                    <strong>{formatPaise((item.product?.price || 0) * item.quantity)}</strong>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {isAuthenticated && cart.items.length > 0 && (
          <div className="drawer-footer">
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.05rem' }}>
              <span>Subtotal</span>
              <strong>{formatPaise(cart.totalAmount)}</strong>
            </div>
            <button className="btn btn-primary" onClick={handleCheckout} disabled={busy}>
              Proceed to Checkout <ArrowRight size={16} />
            </button>
            <button className="btn btn-ghost btn-sm" onClick={clearCart} disabled={busy}>
              Clear Bag
            </button>
          </div>
        )}
      </aside>
    </div>
  );
}
