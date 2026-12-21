import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiRequest } from '../api/client';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const [items, setItems] = useState([]);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setItems([]);
      return;
    }
    try {
      const res = await apiRequest('/api/wishlist');
      setItems(res.data.items || []);
    } catch {
      // Ignore silent fetch errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isWishlisted = useCallback(
    (productId) => items.some((item) => item.productId === productId),
    [items]
  );

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      showToast('Please sign in to save items to your wishlist', 'error');
      return;
    }
    try {
      if (isWishlisted(productId)) {
        await apiRequest(`/api/wishlist/${productId}`, { method: 'DELETE' });
        setItems((prev) => prev.filter((item) => item.productId !== productId));
        showToast('Removed from wishlist', 'info');
      } else {
        const res = await apiRequest('/api/wishlist', {
          method: 'POST',
          body: JSON.stringify({ productId }),
        });
        setItems((prev) => [res.data.item, ...prev]);
        showToast('Saved to wishlist', 'success');
      }
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        items,
        fetchWishlist,
        isWishlisted,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
