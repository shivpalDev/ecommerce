import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CheckCircle2, ArrowLeft, Tag, MapPin, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useToast } from '../context/ToastContext';
import { formatPaise } from '../utils/format';

export default function CheckoutPage() {
  const { user, isAuthenticated } = useAuth();
  const { cart, fetchCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [saveAddress, setSaveAddress] = useState(false);
  const [addressLabel, setAddressLabel] = useState('Home');

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);

  const [form, setForm] = useState({
    shippingName: user?.name || '',
    shippingPhone: '',
    addressLine: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadAddresses = async () => {
    try {
      const res = await apiRequest('/api/addresses');
      const list = res.data.addresses || [];
      setAddresses(list);
      const def = list.find((a) => a.isDefault) || list[0];
      if (def) {
        setForm({
          shippingName: def.shippingName,
          shippingPhone: def.shippingPhone,
          addressLine: def.addressLine,
          city: def.city,
          state: def.state,
          postalCode: def.postalCode,
          country: def.country,
        });
      }
    } catch {
      // Ignore address fetch error
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      loadAddresses();
    }
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return (
      <main className="container page-section empty-state">
        <h2>Please sign in to checkout</h2>
        <Link to="/login" className="btn btn-primary">
          Sign In
        </Link>
      </main>
    );
  }

  if (cart.items.length === 0) {
    return (
      <main className="container page-section empty-state">
        <h2>Your bag is empty</h2>
        <p>Add some products before placing an order.</p>
        <Link to="/" className="btn btn-primary">
          Browse Storefront
        </Link>
      </main>
    );
  }

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const selectSavedAddress = (addr) => {
    setForm({
      shippingName: addr.shippingName,
      shippingPhone: addr.shippingPhone,
      addressLine: addr.addressLine,
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country,
    });
    showToast(`Loaded "${addr.label}" address`, 'info');
  };

  const handleDeleteAddress = async (id) => {
    try {
      await apiRequest(`/api/addresses/${id}`, { method: 'DELETE' });
      setAddresses((prev) => prev.filter((a) => a.id !== id));
      showToast('Address removed', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setCouponBusy(true);
    try {
      const res = await apiRequest('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim().toUpperCase() }),
      });
      setAppliedCoupon(res.data);
      showToast(`Coupon ${res.data.code} applied!`, 'success');
    } catch (err) {
      setAppliedCoupon(null);
      showToast(err.message, 'error');
    } finally {
      setCouponBusy(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (saveAddress) {
        await apiRequest('/api/addresses', {
          method: 'POST',
          body: JSON.stringify({ ...form, label: addressLabel || 'Home', isDefault: addresses.length === 0 }),
        }).catch(() => {});
      }

      const res = await apiRequest('/api/orders', {
        method: 'POST',
        body: JSON.stringify({
          ...form,
          ...(appliedCoupon ? { couponCode: appliedCoupon.code } : {}),
        }),
      });
      await fetchCart();
      showToast('Order placed successfully!', 'success');
      navigate(`/orders?highlight=${res.data.order.id}`);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const discountAmount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const finalTotal = Math.max(0, cart.totalAmount - discountAmount);

  return (
    <main className="container page-section">
      <Link to="/" className="btn btn-ghost btn-sm" style={{ marginBottom: 16 }}>
        <ArrowLeft size={16} /> Continue Shopping
      </Link>
      <h1 className="page-title">Checkout</h1>
      <p className="page-subtitle">Select a saved address or enter new shipping details.</p>

      {addresses.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <strong style={{ fontSize: '0.88rem', display: 'inline-flex', alignItems: 'center', gap: 5, marginBottom: 10 }}>
            <MapPin size={15} /> Saved Addresses
          </strong>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {addresses.map((addr) => (
              <div
                key={addr.id}
                className="card"
                style={{ padding: '12px 14px', minWidth: 220, display: 'flex', justifyContent: 'space-between', gap: 10 }}
              >
                <div style={{ cursor: 'pointer' }} onClick={() => selectSavedAddress(addr)}>
                  <strong>{addr.label}</strong>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                    {addr.addressLine}, {addr.city}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: 4 }}
                  onClick={() => handleDeleteAddress(addr.id)}
                  title="Delete address"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="split-grid">
        <form className="card" onSubmit={handleSubmit}>
          <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>Shipping Address</h2>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                name="shippingName"
                className="form-input"
                required
                minLength={2}
                value={form.shippingName}
                onChange={handleChange}
                placeholder="Alice Customer"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Phone Number</label>
              <input
                name="shippingPhone"
                className="form-input"
                required
                minLength={7}
                value={form.shippingPhone}
                onChange={handleChange}
                placeholder="9876543210"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Address Line</label>
            <input
              name="addressLine"
              className="form-input"
              required
              minLength={5}
              value={form.addressLine}
              onChange={handleChange}
              placeholder="42 MG Road, Indiranagar"
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">City</label>
              <input
                name="city"
                className="form-input"
                required
                minLength={2}
                value={form.city}
                onChange={handleChange}
                placeholder="Bengaluru"
              />
            </div>
            <div className="form-group">
              <label className="form-label">State</label>
              <input
                name="state"
                className="form-input"
                required
                minLength={2}
                value={form.state}
                onChange={handleChange}
                placeholder="Karnataka"
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">Postal Code</label>
              <input
                name="postalCode"
                className="form-input"
                required
                minLength={3}
                value={form.postalCode}
                onChange={handleChange}
                placeholder="560001"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Country</label>
              <input
                name="country"
                className="form-input"
                required
                minLength={2}
                value={form.country}
                onChange={handleChange}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 18 }}>
            <input
              id="saveAddressChk"
              type="checkbox"
              checked={saveAddress}
              onChange={(e) => setSaveAddress(e.target.checked)}
            />
            <label htmlFor="saveAddressChk" style={{ fontSize: '0.88rem' }}>
              Save this address for future orders
            </label>
            {saveAddress && (
              <input
                className="form-input"
                style={{ width: 120, padding: '6px 10px' }}
                value={addressLabel}
                onChange={(e) => setAddressLabel(e.target.value)}
                placeholder="Label (Home)"
              />
            )}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            <CheckCircle2 size={18} />
            {submitting ? 'Placing Order...' : `Place Order (${formatPaise(finalTotal)})`}
          </button>
        </form>

        <aside className="card">
          <h2 style={{ marginTop: 0, fontFamily: 'var(--font-serif)' }}>Order Summary</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 16 }}>
            {cart.items.map((item) => (
              <div
                key={item.id}
                style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.94rem' }}
              >
                <span>
                  {item.product?.name} <span style={{ color: 'var(--text-muted)' }}>× {item.quantity}</span>
                </span>
                <strong>{formatPaise((item.product?.price || 0) * item.quantity)}</strong>
              </div>
            ))}
          </div>

          <form onSubmit={handleApplyCoupon} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              className="form-input"
              placeholder="Promo code (e.g. SAVE10)"
              value={couponInput}
              onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
            />
            <button type="submit" className="btn btn-secondary btn-sm" disabled={couponBusy}>
              <Tag size={14} /> Apply
            </button>
          </form>

          {appliedCoupon && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                color: 'var(--success)',
                fontSize: '0.92rem',
                marginBottom: 8,
              }}
            >
              <span>
                Discount ({appliedCoupon.code})
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '0 6px', fontSize: '0.78rem' }}
                  onClick={() => {
                    setAppliedCoupon(null);
                    setCouponInput('');
                  }}
                >
                  Remove
                </button>
              </span>
              <strong>-{formatPaise(discountAmount)}</strong>
            </div>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid var(--border)', margin: '14px 0' }} />
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '1.1rem' }}>
            <strong>Total</strong>
            <strong>{formatPaise(finalTotal)}</strong>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 10 }}>
            Final prices, coupons &amp; stock are verified securely on the server during checkout.
          </p>
        </aside>
      </div>
    </main>
  );
}
