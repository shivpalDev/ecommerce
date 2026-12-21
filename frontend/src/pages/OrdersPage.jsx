import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PackageCheck, MapPin, XCircle } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPaise, getOrderStatusBadgeClass } from '../utils/format';

export default function OrdersPage() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [searchParams] = useSearchParams();
  const highlightId = searchParams.get('highlight');

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const res = await apiRequest('/api/orders/my');
      setOrders(res.data.orders);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isAuthenticated) {
      setLoading(false);
      return;
    }
    loadOrders();
  }, [isAuthenticated]);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const res = await apiRequest(`/api/orders/${orderId}/cancel`, { method: 'PATCH' });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data.order : o)));
      showToast('Order cancelled and stock restored', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setCancellingId(null);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="container page-section empty-state">
        <h2>Sign in to view your orders</h2>
        <Link to="/login" className="btn btn-primary">
          Sign In
        </Link>
      </main>
    );
  }

  return (
    <main className="container page-section">
      <h1 className="page-title">My Orders</h1>
      <p className="page-subtitle">Track the status and details of your purchases.</p>

      {error && (
        <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading your orders...</div>
      ) : orders.length === 0 ? (
        <div className="card empty-state">
          <PackageCheck size={40} style={{ opacity: 0.45, marginBottom: 10 }} />
          <h3>No orders yet</h3>
          <p>When you place an order, it will appear here.</p>
          <Link to="/" className="btn btn-primary">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {orders.map((order) => (
            <article
              key={order.id}
              className="card"
              style={
                highlightId === order.id
                  ? { borderColor: 'var(--accent)', boxShadow: '0 0 0 2px var(--accent-soft)' }
                  : undefined
              }
            >
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                  paddingBottom: 14,
                  borderBottom: '1px solid var(--border)',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    Order ID: <code>{order.id}</code>
                  </div>
                  <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                    Placed on {formatDate(order.createdAt)}
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                  <span className={getOrderStatusBadgeClass(order.status)}>{order.status}</span>
                  <strong style={{ fontSize: '1.1rem' }}>{formatPaise(order.totalAmount)}</strong>
                  {order.status === 'PENDING' && (
                    <button
                      className="btn btn-danger btn-sm"
                      disabled={cancellingId === order.id}
                      onClick={() => handleCancelOrder(order.id)}
                    >
                      <XCircle size={14} />
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  )}
                </div>
              </div>

              <div className="split-grid" style={{ marginTop: 16 }}>
                <div>
                  <strong style={{ fontSize: '0.88rem', display: 'block', marginBottom: 8 }}>
                    Items
                  </strong>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {order.items?.map((item) => (
                      <div
                        key={item.id}
                        style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.92rem' }}
                      >
                        <span>
                          {item.productName}{' '}
                          <span style={{ color: 'var(--text-muted)' }}>× {item.quantity}</span>
                        </span>
                        <span>{formatPaise(item.unitPrice * item.quantity)}</span>
                      </div>
                    ))}
                    {order.couponCode && (
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          fontSize: '0.88rem',
                          color: 'var(--success)',
                        }}
                      >
                        <span>Promo ({order.couponCode})</span>
                        <span>-{formatPaise(order.discountAmount)}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                  <strong
                    style={{
                      fontSize: '0.88rem',
                      color: 'var(--text)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      marginBottom: 6,
                    }}
                  >
                    <MapPin size={14} /> Shipping Address
                  </strong>
                  <div>{order.shippingName}</div>
                  <div>{order.addressLine}</div>
                  <div>
                    {order.city}, {order.state} {order.postalCode}
                  </div>
                  <div>
                    {order.country} • {order.shippingPhone}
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
