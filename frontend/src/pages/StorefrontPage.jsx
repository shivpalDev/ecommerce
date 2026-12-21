import { useEffect, useState } from 'react';
import { Search, ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import ProductCard from '../components/ProductCard';

const CATEGORIES = ['All', 'Electronics', 'Home', 'Fashion', 'Accessories', 'Books'];

export default function StorefrontPage() {
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 8, total: 0, totalPages: 1 });
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('newest');
  const [minPriceRupees, setMinPriceRupees] = useState('');
  const [maxPriceRupees, setMaxPriceRupees] = useState('');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    async function loadProducts() {
      setLoading(true);
      setError('');
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '8',
          sort,
        });
        if (debouncedSearch) params.set('search', debouncedSearch);
        if (category !== 'All') params.set('category', category);
        if (minPriceRupees !== '' && Number(minPriceRupees) >= 0) {
          params.set('minPrice', String(Math.round(Number(minPriceRupees) * 100)));
        }
        if (maxPriceRupees !== '' && Number(maxPriceRupees) >= 0) {
          params.set('maxPrice', String(Math.round(Number(maxPriceRupees) * 100)));
        }

        const res = await apiRequest(`/api/products?${params.toString()}`);
        if (!active) return;
        setProducts(res.data.products);
        setPagination(res.data.pagination);
      } catch (err) {
        if (!active) return;
        setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadProducts();
    return () => {
      active = false;
    };
  }, [page, debouncedSearch, category, sort, minPriceRupees, maxPriceRupees]);

  return (
    <main className="container" style={{ paddingBottom: 48 }}>
      <section className="hero">
        <span className="hero-eyebrow" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Sparkles size={14} /> Curated Essentials
        </span>
        <h1>Thoughtfully crafted goods for everyday living.</h1>
        <p>
          Explore our handpicked collection with real-time inventory, instant cart updates, and
          seamless order tracking.
        </p>
      </section>

      <div className="toolbar">
        <div className="search-box">
          <Search size={18} />
          <input
            type="search"
            className="search-input"
            placeholder="Search products by name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 }}>
          <input
            type="number"
            min="0"
            placeholder="Min ₹"
            className="form-input"
            style={{ width: 95, padding: '9px 10px' }}
            value={minPriceRupees}
            onChange={(e) => {
              setMinPriceRupees(e.target.value);
              setPage(1);
            }}
          />
          <input
            type="number"
            min="0"
            placeholder="Max ₹"
            className="form-input"
            style={{ width: 95, padding: '9px 10px' }}
            value={maxPriceRupees}
            onChange={(e) => {
              setMaxPriceRupees(e.target.value);
              setPage(1);
            }}
          />
          <select
            className="form-select"
            style={{ width: 165, padding: '9px 12px' }}
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Sort: Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>
      </div>

      <div className="category-pills" style={{ marginBottom: 24 }}>
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            className={`pill ${category === cat ? 'active' : ''}`}
            onClick={() => {
              setCategory(cat);
              setPage(1);
            }}
          >
            {cat}
          </button>
        ))}
      </div>

      {error && (
        <div className="card" style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}>
          {error}
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading curated products...</div>
      ) : products.length === 0 ? (
        <div className="card empty-state">
          <h3>No products found</h3>
          <p>Try clearing your search or switching filters.</p>
          {(search || category !== 'All' || minPriceRupees || maxPriceRupees) && (
            <button
              className="btn btn-secondary"
              onClick={() => {
                setSearch('');
                setCategory('All');
                setMinPriceRupees('');
                setMaxPriceRupees('');
                setSort('newest');
                setPage(1);
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="product-grid">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>

          {pagination.totalPages > 1 && (
            <div className="pagination">
              <button
                className="btn btn-secondary btn-sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
              >
                <ChevronLeft size={16} /> Prev
              </button>
              <span style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
                Page <strong>{pagination.page}</strong> of <strong>{pagination.totalPages}</strong>
              </span>
              <button
                className="btn btn-secondary btn-sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next <ChevronRight size={16} />
              </button>
            </div>
          )}
        </>
      )}
    </main>
  );
}
