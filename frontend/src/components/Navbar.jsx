import { Link, NavLink, useNavigate } from 'react-router-dom';
import { ShoppingBag, LogOut, ShieldCheck, Heart, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { useWishlist } from '../context/WishlistContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const { items: wishlistItems } = useWishlist();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <img
            src="/oyelelo-logo.svg"
            alt="OyeLeLo Logo"
            style={{ width: 32, height: 32, borderRadius: 8, display: 'block' }}
          />
          <span>
            Oye<span style={{ color: 'var(--accent)' }}>LeLo</span>
          </span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Shop
          </NavLink>
          {isAuthenticated && (
            <>
              <NavLink
                to="/orders"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My Orders
              </NavLink>
              <NavLink
                to="/wishlist"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
              >
                <Heart size={15} />
                Wishlist{wishlistItems.length > 0 ? ` (${wishlistItems.length})` : ''}
              </NavLink>
            </>
          )}
          {isAdmin && (
            <NavLink
              to="/admin"
              className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <ShieldCheck size={16} />
              Admin Studio
            </NavLink>
          )}
        </nav>

        <div className="nav-actions">
          <button
            className="icon-btn"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open shopping cart"
            title="Shopping Cart"
          >
            <ShoppingBag size={19} />
            {cart.totalItems > 0 && <span className="cart-badge">{cart.totalItems}</span>}
          </button>

          {isAuthenticated ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <span
                className="badge badge-neutral"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 11px' }}
              >
                <User size={13} />
                {user.name.split(' ')[0]}
              </span>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout} title="Sign out">
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Join
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
