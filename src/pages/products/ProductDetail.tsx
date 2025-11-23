import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Edit, ArrowLeft, Trash2, Package, DollarSign, Calendar, TrendingUp } from 'lucide-react';
import { format } from 'date-fns';

import { useProductDetail, useProducts } from '@/hooks/useProducts';
import { useDashboardMetrics } from '@/hooks/useDashboardMetrics';
import type { Product } from '@/types/product';
import ProductForm, { type ProductFormData } from '@/components/products/ProductForm';
import { toast } from '@/utils/toast';
import { useAuth } from '@/utils/auth';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const ProductDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  const [showEditForm, setShowEditForm] = useState(false);

  if (!id) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Invalid product ID</p>
      </div>
    );
  }

  const { product, isLoading, error } = useProductDetail(id);
  const { updateProduct, deleteProduct, uploadImage, deleteImage } = useProducts();
  const { data: dashboardData } = useDashboardMetrics();

  // Get revenue for this product from dashboard
  const productRevenue = dashboardData?.topProducts.find((p) => p.id === id)?.revenue ?? 0;

  const handleUpdateProduct = async (data: ProductFormData) => {
    if (!product) return;

    try {
      await updateProduct.mutateAsync({
        id: product.id,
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
        title: 'Product updated',
        description: 'Product information has been updated.',
      });
      setShowEditForm(false);
    } catch (err) {
      toast.error({
        title: 'Failed to update product',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleDeleteProduct = async () => {
    if (!product) return;

    if (!confirm(`Are you sure you want to delete "${product.name}"? This action cannot be undone.`)) {
      return;
    }

    try {
      // Delete image if exists
      if (product.image_url) {
        try {
          await deleteImage.mutateAsync(product.image_url);
        } catch (err) {
          console.warn('Failed to delete image:', err);
          // Continue with product deletion even if image deletion fails
        }
      }

      await deleteProduct.mutateAsync(product.id);
      toast.success({
        title: 'Product deleted',
        description: `${product.name} has been deleted.`,
      });
      navigate('/products');
    } catch (err) {
      toast.error({
        title: 'Failed to delete product',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleImageUpload = async (file: File): Promise<string> => {
    if (!product) {
      throw new Error('Product not loaded');
    }
    const imageUrl = await uploadImage.mutateAsync({ productId: product.id, file });
    // Immediately update the product with the new image URL
    await updateProduct.mutateAsync({
      id: product.id,
      image_url: imageUrl,
    });
    return imageUrl;
  };

  const handleImageDelete = async (imageUrl: string): Promise<void> => {
    if (!product) {
      throw new Error('Product not loaded');
    }
    await deleteImage.mutateAsync(imageUrl);
    // Immediately update the product to remove the image URL
    await updateProduct.mutateAsync({
      id: product.id,
      image_url: null,
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Error loading product: {error?.message ?? 'Product not found'}</p>
        <Link to="/products" className="text-brand-600 hover:text-brand-700">
          ← Back to Products
        </Link>
      </div>
    );
  }

  const stockStatus =
    product.stock === 0
      ? 'bg-red-100 text-red-700'
      : product.stock < 10
      ? 'bg-amber-100 text-amber-700'
      : 'bg-emerald-100 text-emerald-700';

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/products"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-slate-900">{product.name}</h1>
              <span className={`rounded-full px-3 py-1 text-xs font-semibold ${stockStatus}`}>
                {product.stock} in stock
              </span>
            </div>
            <p className="text-sm text-slate-500">{product.sku}</p>
          </div>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowEditForm(true)}
              className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
            >
              <Edit className="h-4 w-4" />
              Edit Product
            </button>
            <button
              type="button"
              onClick={handleDeleteProduct}
              className="flex items-center gap-2 rounded-lg border border-red-300 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </button>
          </div>
        )}
      </div>

      {/* Edit Form Modal */}
      {showEditForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <ProductForm
              onSubmit={handleUpdateProduct}
              onCancel={() => setShowEditForm(false)}
              initialData={product}
              onImageUpload={handleImageUpload}
              onImageDelete={handleImageDelete}
            />
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Product Image & Details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Product Image */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Product Image</h2>
            <div className="aspect-square rounded-lg border border-slate-200 overflow-hidden bg-slate-100">
              {product.image_url ? (
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-slate-400">
                  <Package className="h-24 w-24" />
                </div>
              )}
            </div>
          </div>

          {/* Product Details */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Product Details</h2>
            <dl className="space-y-4">
              <div>
                <dt className="text-xs font-medium text-slate-500 mb-1">SKU</dt>
                <dd className="text-sm font-medium text-slate-900">{product.sku}</dd>
              </div>

              {product.size && (
                <div>
                  <dt className="text-xs font-medium text-slate-500 mb-1">Size</dt>
                  <dd className="text-sm text-slate-900">{product.size}</dd>
                </div>
              )}

              {product.finish && (
                <div>
                  <dt className="text-xs font-medium text-slate-500 mb-1">Finish</dt>
                  <dd className="text-sm text-slate-900">{product.finish}</dd>
                </div>
              )}

              <div>
                <dt className="text-xs font-medium text-slate-500 mb-1">Price</dt>
                <dd className="text-2xl font-bold text-slate-900">
                  {currencyFormatter.format(product.price)}
                </dd>
              </div>

              <div>
                <dt className="text-xs font-medium text-slate-500 mb-1">Stock</dt>
                <dd className="text-sm font-medium text-slate-900">
                  {product.stock} units
                  {product.stock === 0 && (
                    <span className="ml-2 text-xs text-red-600">(Out of Stock)</span>
                  )}
                </dd>
              </div>

              {product.description && (
                <div>
                  <dt className="text-xs font-medium text-slate-500 mb-1">Description</dt>
                  <dd className="text-sm text-slate-700 whitespace-pre-wrap">
                    {product.description}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>

        {/* Right Column - Metadata & Revenue */}
        <div className="space-y-6">
          {/* Revenue Metrics */}
          {productRevenue > 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="h-5 w-5 text-brand-600" />
                <h2 className="text-lg font-semibold text-slate-900">Revenue</h2>
              </div>
              <div>
                <p className="text-3xl font-bold text-slate-900">
                  {currencyFormatter.format(productRevenue)}
                </p>
                <p className="text-xs text-slate-500 mt-1">Total revenue from opportunities</p>
              </div>
            </div>
          )}

          {/* Metadata */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Details</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Created</dt>
                <dd className="text-slate-900">
                  {format(new Date(product.created_at), 'MMM d, yyyy h:mm a')}
                </dd>
              </div>
              {product.updated_at && product.updated_at !== product.created_at && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Last Updated</dt>
                  <dd className="text-slate-900">
                    {format(new Date(product.updated_at), 'MMM d, yyyy h:mm a')}
                  </dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ProductDetail;

