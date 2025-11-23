import { Link } from 'react-router-dom';
import { Package } from 'lucide-react';

import type { Product } from '@/types/product';

interface ProductCardProps {
  product: Product;
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const ProductCard = ({ product }: ProductCardProps) => {
  const imageUrl = product.image_url || null;
  const stockStatus =
    product.stock === 0
      ? 'bg-red-100 text-red-700'
      : product.stock < 10
      ? 'bg-amber-100 text-amber-700'
      : 'bg-emerald-100 text-emerald-700';

  return (
    <Link
      to={`/products/${product.id}`}
      className="block rounded-xl border border-slate-200 bg-white overflow-hidden shadow-sm transition-shadow hover:shadow-md"
    >
      {/* Image */}
      <div className="aspect-square bg-slate-100 relative overflow-hidden">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={product.name}
            className="w-full h-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-slate-400">
            <Package className="h-16 w-16" />
          </div>
        )}
        {/* Stock Badge */}
        <div className="absolute top-2 right-2">
          <span
            className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-semibold ${stockStatus}`}
          >
            {product.stock} in stock
          </span>
        </div>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="mb-2">
          <p className="text-xs font-medium text-slate-500 mb-1">{product.sku}</p>
          <h3 className="text-lg font-semibold text-slate-900 line-clamp-2">{product.name}</h3>
        </div>

        <div className="space-y-1 mb-3 text-sm text-slate-600">
          {product.size && <p>Size: {product.size}</p>}
          {product.finish && <p>Finish: {product.finish}</p>}
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-slate-200">
          <span className="text-xl font-bold text-slate-900">{currencyFormatter.format(product.price)}</span>
          {product.stock === 0 && (
            <span className="text-xs font-medium text-red-600">Out of Stock</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default ProductCard;


