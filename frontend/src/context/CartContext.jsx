import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [cart, setCart] = useState({ items: [], totalAmount: 0, totalItems: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], totalAmount: 0, totalItems: 0 });
      return;
    }
    try {
      const res = await apiRequest('/api/cart');
      setCart(res.data.cart);
    } catch {
      // Ignore silent fetch errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addItem = async (productId, quantity = 1) => {
    if (!isAuthenticated) {
      showToast('Please sign in to add items to your cart', 'error');
      return false;
    }
    setBusy(true);
    try {
      const res = await apiRequest('/api/cart/items', {
        method: 'POST',
        body: JSON.stringify({ productId, quantity }),
      });
      setCart(res.data.cart);
      showToast('Added to cart', 'success');
      setDrawerOpen(true);
      return true;
    } catch (err) {
      showToast(err.message, 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const updateQuantity = async (productId, quantity) => {
    setBusy(true);
    try {
      const res = await apiRequest(`/api/cart/items/${productId}`, {
        method: 'PATCH',
        body: JSON.stringify({ quantity }),
      });
      setCart(res.data.cart);
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (productId) => {
    setBusy(true);
    try {
      const res = await apiRequest(`/api/cart/items/${productId}`, {
        method: 'DELETE',
      });
      setCart(res.data.cart);
      showToast('Item removed', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const clearCart = async () => {
    setBusy(true);
    try {
      const res = await apiRequest('/api/cart', { method: 'DELETE' });
      setCart(res.data.cart);
      showToast('Cart cleared', 'info');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        busy,
        drawerOpen,
        setDrawerOpen,
        fetchCart,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
