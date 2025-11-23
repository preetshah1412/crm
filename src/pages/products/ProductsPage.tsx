import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowUpDown } from 'lucide-react';

import { useProducts } from '@/hooks/useProducts';
import type { ProductFilters, ProductSort } from '@/types/product';
import ProductCard from '@/components/products/ProductCard';
import ProductForm, { type ProductFormData } from '@/components/products/ProductForm';
import { toast } from '@/utils/toast';
import { useAuth } from '@/utils/auth';

const ProductsPage = () => {
  const navigate = useNavigate();
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [filters, setFilters] = useState<ProductFilters>({});
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<ProductSort>('name_asc');
  const [showForm, setShowForm] = useState(false);

  // Combine search with filters
  const queryFilters: ProductFilters = {
    ...filters,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const { products, isLoading, error, createProduct, uploadImage } = useProducts(queryFilters, sort);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleFilterChange = (key: keyof ProductFilters, value: string | undefined) => {
    setFilters((prev) => {
      const updated = { ...prev };
      if (value === '' || value === undefined) {
        delete updated[key];
      } else {
        updated[key] = value;
      }
      return updated;
    });
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSort(e.target.value as ProductSort);
  };

  const handleCreateProduct = async (data: ProductFormData) => {
    try {
      const newProduct = await createProduct.mutateAsync({
        sku: data.sku,
        name: data.name,
        size: data.size,
        finish: data.finish,
        price: data.price,
        stock: data.stock,
        image_url: data.image_url,
        description: data.description,
      });
      toast.success({
        title: 'Product created',
        description: `${data.name} has been added.`,
      });
      setShowForm(false);
      // Navigate to the new product detail page
      navigate(`/products/${newProduct.id}`);
    } catch (err) {
      toast.error({
        title: 'Failed to create product',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };


  // Get unique finishes and sizes for filter options
  const uniqueFinishes = useMemo(() => {
    const finishes = products
      .map((p) => p.finish)
      .filter((f): f is string => !!f);
    return Array.from(new Set(finishes)).sort();
  }, [products]);

  const uniqueSizes = useMemo(() => {
    const sizes = products
      .map((p) => p.size)
      .filter((s): s is string => !!s);
    return Array.from(new Set(sizes)).sort();
  }, [products]);

  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Products</h1>
          <p className="text-sm text-slate-500">
            Manage tile SKUs, pricing, and stock levels.
          </p>
        </div>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
          >
            <Plus className="h-4 w-4" />
            New Product
          </button>
        )}
      </header>

      {/* Search and Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="space-y-4">
          {/* Search Bar */}
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-slate-700 mb-1">
              Search
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                id="search"
                placeholder="Search by SKU or name..."
                value={search}
                onChange={handleSearchChange}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* Filters and Sort */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="finish-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Finish
              </label>
              <select
                id="finish-filter"
                value={filters.finish ?? ''}
                onChange={(e) => handleFilterChange('finish', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Finishes</option>
                {uniqueFinishes.map((finish) => (
                  <option key={finish} value={finish}>
                    {finish}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="size-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Size
              </label>
              <select
                id="size-filter"
                value={filters.size ?? ''}
                onChange={(e) => handleFilterChange('size', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Sizes</option>
                {uniqueSizes.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sort" className="block text-sm font-medium text-slate-700 mb-1">
                Sort By
              </label>
              <div className="relative">
                <ArrowUpDown className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  id="sort"
                  value={sort}
                  onChange={handleSortChange}
                  className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                >
                  <option value="name_asc">Name (A-Z)</option>
                  <option value="name_desc">Name (Z-A)</option>
                  <option value="price_asc">Price (Low to High)</option>
                  <option value="price_desc">Price (High to Low)</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Product Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <ProductForm
              onSubmit={handleCreateProduct}
              onCancel={() => setShowForm(false)}
              // Don't allow image upload for new products - they can add it after creation
              onImageUpload={undefined}
            />
          </div>
        </div>
      )}

      {/* Products Grid */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading products...</div>
        )}

        {error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading products</p>
            <p className="mt-1 text-xs text-slate-500">{error.message}</p>
          </div>
        )}

        {!isLoading && !error && products.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">No products found.</p>
            {Object.keys(filters).length > 0 || search.trim() ? (
              <button
                type="button"
                onClick={() => {
                  setFilters({});
                  setSearch('');
                }}
                className="mt-2 text-sm text-brand-600 hover:text-brand-700"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        )}

        {!isLoading && !error && products.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default ProductsPage;
