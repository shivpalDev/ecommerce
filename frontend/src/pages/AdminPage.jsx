import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Pencil, Trash2, AlertTriangle, TrendingUp } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatPaise, getOrderStatusBadgeClass } from '../utils/format';

const EMPTY_PRODUCT_FORM = {
  name: '',
  description: '',
  priceRupees: '',
  stock: '10',
  category: 'Electronics',
  imageUrl: '',
};

const EMPTY_COUPON_FORM = {
  code: '',
  discountType: 'PERCENTAGE',
  discountValue: '10',
  minOrderRupees: '0',
  maxUses: '',
};

const ALLOWED_TRANSITIONS = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['SHIPPED', 'CANCELLED'],
  SHIPPED: ['DELIVERED'],
  DELIVERED: [],
  CANCELLED: [],
};

export default function AdminPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderStatusFilter, setOrderStatusFilter] = useState('');
  const [coupons, setCoupons] = useState([]);

  const [form, setForm] = useState(EMPTY_PRODUCT_FORM);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [couponForm, setCouponForm] = useState(EMPTY_COUPON_FORM);
  const [savingCoupon, setSavingCoupon] = useState(false);

  const loadAll = async () => {
    try {
      const [prodRes, analyticsRes, ordersRes, couponsRes] = await Promise.all([
        apiRequest('/api/products?limit=100'),
        apiRequest('/api/admin/analytics'),
        apiRequest(`/api/orders?limit=50${orderStatusFilter ? `&status=${orderStatusFilter}` : ''}`),
        apiRequest('/api/coupons'),
      ]);
      setProducts(prodRes.data.products);
      setAnalytics(analyticsRes.data);
      setOrders(ordersRes.data.orders);
      setCoupons(couponsRes.data.coupons);
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  useEffect(() => {
    if (isAdmin) loadAll();
  }, [isAdmin, orderStatusFilter]);

  if (authLoading) return <div className="container page-section empty-state">Loading...</div>;

  if (!isAdmin) {
    return (
      <main className="container page-section empty-state">
        <h2>Admin Access Required</h2>
        <p>Sign in with an administrator account to access Admin Studio.</p>
        <Link to="/login" className="btn btn-primary">
          Sign In
        </Link>
      </main>
    );
  }

  const handleProductSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const priceInPaise = Math.round(Number(form.priceRupees) * 100);
      const payload = {
        name: form.name.trim(),
        description: form.description.trim(),
        price: priceInPaise,
        stock: Number(form.stock),
        category: form.category.trim(),
        imageUrl: form.imageUrl.trim() || null,
      };

      if (editingId) {
        await apiRequest(`/api/products/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        showToast('Product updated', 'success');
      } else {
        await apiRequest('/api/products', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Product created', 'success');
      }

      setForm(EMPTY_PRODUCT_FORM);
      setEditingId(null);
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      description: product.description,
      priceRupees: String(product.price / 100),
      stock: String(product.stock),
      category: product.category,
      imageUrl: product.imageUrl || '',
    });
  };

  const handleDeactivate = async (id) => {
    try {
      await apiRequest(`/api/products/${id}`, { method: 'DELETE' });
      showToast('Product deactivated', 'info');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      const res = await apiRequest('/api/products/upload', {
        method: 'POST',
        body: formData,
      });
      setForm((prev) => ({ ...prev, imageUrl: res.data.imageUrl }));
      showToast('Image uploaded to Cloudinary!', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await apiRequest(`/api/orders/${orderId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      showToast(`Order updated to ${nextStatus}`, 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleCouponSubmit = async (e) => {
    e.preventDefault();
    setSavingCoupon(true);
    try {
      const discountValue =
        couponForm.discountType === 'PERCENTAGE'
          ? Number(couponForm.discountValue)
          : Math.round(Number(couponForm.discountValue) * 100);
      await apiRequest('/api/coupons', {
        method: 'POST',
        body: JSON.stringify({
          code: couponForm.code.trim().toUpperCase(),
          discountType: couponForm.discountType,
          discountValue,
          minOrderAmount: Math.round(Number(couponForm.minOrderRupees || 0) * 100),
          maxUses: couponForm.maxUses ? Number(couponForm.maxUses) : null,
        }),
      });
      setCouponForm(EMPTY_COUPON_FORM);
      showToast('Coupon created', 'success');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingCoupon(false);
    }
  };

  const handleToggleCoupon = async (coupon) => {
    try {
      await apiRequest(`/api/coupons/${coupon.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleDeleteCoupon = async (id) => {
    try {
      await apiRequest(`/api/coupons/${id}`, { method: 'DELETE' });
      showToast('Coupon deleted', 'info');
      await loadAll();
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <main className="container page-section">
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 16,
          marginBottom: 24,
        }}
      >
        <div>
          <h1 className="page-title">Admin Studio</h1>
          <p className="page-subtitle" style={{ marginBottom: 0 }}>
            Analytics, catalog inventory, order fulfillment, and promo codes.
          </p>
        </div>

        <div className="category-pills">
          <button className={`pill ${tab === 'analytics' ? 'active' : ''}`} onClick={() => setTab('analytics')}>
            Analytics
          </button>
          <button className={`pill ${tab === 'products' ? 'active' : ''}`} onClick={() => setTab('products')}>
            Products ({products.length})
          </button>
          <button className={`pill ${tab === 'orders' ? 'active' : ''}`} onClick={() => setTab('orders')}>
            Orders ({orders.length})
          </button>
          <button className={`pill ${tab === 'coupons' ? 'active' : ''}`} onClick={() => setTab('coupons')}>
            Coupons ({coupons.length})
          </button>
        </div>
      </div>

      {tab === 'analytics' && analytics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
            <div className="card">
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Total Revenue</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4 }}>
                {formatPaise(analytics.totalRevenue)}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Total Orders</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4 }}>
                {analytics.totalOrders}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Active Products</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4 }}>
                {analytics.activeProductsCount}
              </div>
            </div>
            <div className="card">
              <div style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>Pending Orders</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 700, marginTop: 4, color: 'var(--accent)' }}>
                {analytics.ordersByStatus?.PENDING || 0}
              </div>
            </div>
          </div>

          <div className="split-grid">
            <div className="card">
              <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <TrendingUp size={18} /> Top Selling Products
              </h2>
              {analytics.topProducts.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>No sales recorded yet.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Units Sold</th>
                        <th>Revenue</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.topProducts.map((tp) => (
                        <tr key={tp.productId}>
                          <td><strong>{tp.productName}</strong></td>
                          <td>{tp.unitsSold}</td>
                          <td>{formatPaise(tp.revenue)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="card">
              <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)', display: 'flex', alignItems: 'center', gap: 8 }}>
                <AlertTriangle size={18} color="#b45309" /> Low Stock Alerts (&le; 5)
              </h2>
              {analytics.lowStockProducts.length === 0 ? (
                <p style={{ color: 'var(--text-muted)' }}>All active products are well stocked.</p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Stock</th>
                      </tr>
                    </thead>
                    <tbody>
                      {analytics.lowStockProducts.map((p) => (
                        <tr key={p.id}>
                          <td><strong>{p.name}</strong></td>
                          <td>
                            <span className={`badge ${p.stock === 0 ? 'badge-danger' : 'badge-warning'}`}>
                              {p.stock} left
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="split-grid">
          <div className="card">
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>Active Catalog</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Category</th>
                    <th>Price</th>
                    <th>Stock</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td><strong>{p.name}</strong></td>
                      <td>{p.category}</td>
                      <td>{formatPaise(p.price)}</td>
                      <td>{p.stock}</td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => startEdit(p)} title="Edit">
                            <Pencil size={14} />
                          </button>
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeactivate(p.id)} title="Deactivate">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {products.length === 0 && (
                    <tr>
                      <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No active products yet. Create one on the right!
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <form className="card" onSubmit={handleProductSubmit}>
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>
              {editingId ? 'Edit Product' : 'Add Product'}
            </h2>
            <div className="form-group">
              <label className="form-label">Name</label>
              <input
                className="form-input"
                required
                minLength={2}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Ceramic Pour-Over Set"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                className="form-textarea"
                rows={3}
                required
                minLength={5}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Price (₹ INR)</label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  className="form-input"
                  required
                  value={form.priceRupees}
                  onChange={(e) => setForm({ ...form, priceRupees: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Stock</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  required
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Category</label>
              <input
                className="form-input"
                required
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Product Image (Upload or URL)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/gif"
                className="form-input"
                style={{ marginBottom: 8 }}
                disabled={uploadingImage}
                onChange={handleImageUpload}
              />
              {uploadingImage && (
                <div style={{ fontSize: '0.82rem', color: 'var(--accent)', marginBottom: 6 }}>
                  Uploading image to Cloudinary...
                </div>
              )}
              <input
                type="url"
                className="form-input"
                placeholder="https://res.cloudinary.com/..."
                value={form.imageUrl}
                onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              />
              {form.imageUrl && (
                <img
                  src={form.imageUrl}
                  alt="Preview"
                  style={{
                    marginTop: 8,
                    width: '100%',
                    maxHeight: 140,
                    objectFit: 'cover',
                    borderRadius: 8,
                    border: '1px solid var(--border)',
                  }}
                />
              )}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={saving}>
                <Plus size={16} />
                {saving ? 'Saving...' : editingId ? 'Update Product' : 'Create Product'}
              </button>
              {editingId && (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    setEditingId(null);
                    setForm(EMPTY_PRODUCT_FORM);
                  }}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {tab === 'orders' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-serif)' }}>All Customer Orders</h2>
            <select
              className="form-select"
              style={{ width: 180 }}
              value={orderStatusFilter}
              onChange={(e) => setOrderStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="SHIPPED">SHIPPED</option>
              <option value="DELIVERED">DELIVERED</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Update Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td>
                      <strong>{ord.shippingName}</strong>
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        {ord.user?.email || ord.city}
                      </div>
                    </td>
                    <td style={{ fontSize: '0.84rem', color: 'var(--text-muted)' }}>
                      {formatDate(ord.createdAt)}
                    </td>
                    <td><strong>{formatPaise(ord.totalAmount)}</strong></td>
                    <td>
                      <span className={getOrderStatusBadgeClass(ord.status)}>{ord.status}</span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {(ALLOWED_TRANSITIONS[ord.status] || []).map((nextStatus) => (
                          <button
                            key={nextStatus}
                            className={`btn btn-sm ${nextStatus === 'CANCELLED' ? 'btn-danger' : 'btn-secondary'}`}
                            onClick={() => handleStatusChange(ord.id, nextStatus)}
                          >
                            {nextStatus}
                          </button>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                      No orders found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'coupons' && (
        <div className="split-grid">
          <div className="card">
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>Promo Coupons</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Code</th>
                    <th>Discount</th>
                    <th>Min Order</th>
                    <th>Uses</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {coupons.map((c) => (
                    <tr key={c.id}>
                      <td><code><strong>{c.code}</strong></code></td>
                      <td>
                        {c.discountType === 'PERCENTAGE'
                          ? `${c.discountValue}%`
                          : formatPaise(c.discountValue)}
                      </td>
                      <td>{formatPaise(c.minOrderAmount)}</td>
                      <td>{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ''}</td>
                      <td>
                        <button
                          className={`badge ${c.isActive ? 'badge-success' : 'badge-neutral'}`}
                          style={{ border: 'none', cursor: 'pointer' }}
                          onClick={() => handleToggleCoupon(c)}
                        >
                          {c.isActive ? 'Active' : 'Paused'}
                        </button>
                      </td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteCoupon(c.id)}>
                          <Trash2 size={14} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {coupons.length === 0 && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No promo codes yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <form className="card" onSubmit={handleCouponSubmit}>
            <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>Create Coupon</h2>
            <div className="form-group">
              <label className="form-label">Code</label>
              <input
                className="form-input"
                required
                minLength={3}
                value={couponForm.code}
                onChange={(e) => setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })}
                placeholder="WELCOME10"
              />
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Type</label>
                <select
                  className="form-select"
                  value={couponForm.discountType}
                  onChange={(e) => setCouponForm({ ...couponForm, discountType: e.target.value })}
                >
                  <option value="PERCENTAGE">Percentage (%)</option>
                  <option value="FIXED">Fixed (₹ INR)</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">
                  {couponForm.discountType === 'PERCENTAGE' ? 'Percent (1-100)' : 'Amount (₹)'}
                </label>
                <input
                  type="number"
                  min="1"
                  max={couponForm.discountType === 'PERCENTAGE' ? '100' : undefined}
                  className="form-input"
                  required
                  value={couponForm.discountValue}
                  onChange={(e) => setCouponForm({ ...couponForm, discountValue: e.target.value })}
                />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Min Order (₹)</label>
                <input
                  type="number"
                  min="0"
                  className="form-input"
                  value={couponForm.minOrderRupees}
                  onChange={(e) => setCouponForm({ ...couponForm, minOrderRupees: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Max Uses (optional)</label>
                <input
                  type="number"
                  min="1"
                  className="form-input"
                  value={couponForm.maxUses}
                  onChange={(e) => setCouponForm({ ...couponForm, maxUses: e.target.value })}
                  placeholder="Unlimited"
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={savingCoupon}>
              <Plus size={16} />
              {savingCoupon ? 'Creating...' : 'Create Coupon'}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
