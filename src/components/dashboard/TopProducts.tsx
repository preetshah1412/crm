import type { TopProductMetric } from '@/hooks/useDashboardMetrics';

interface TopProductsProps {
  data: TopProductMetric[];
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const TopProducts = ({ data }: TopProductsProps) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Top Tiles by Revenue</h3>
          <p className="text-sm text-slate-500">Best performing SKUs this quarter.</p>
        </div>
      </header>
      <ul className="space-y-3" data-testid="top-products">
        {data.map((product) => (
          <li
            key={product.id}
            className="flex items-center justify-between rounded-xl border border-slate-100 px-3 py-2"
          >
            <div>
              <p className="text-sm font-semibold text-slate-900">{product.name}</p>
              <p className="text-xs text-slate-500">SKU: {product.sku}</p>
            </div>
            <p className="text-sm font-semibold text-slate-900">
              {currencyFormatter.format(product.revenue)}
            </p>
          </li>
        ))}
        {data.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-200 px-3 py-4 text-center text-sm text-slate-500">
            No product data yet.
          </li>
        )}
      </ul>
    </div>
  );
};

export default TopProducts;
