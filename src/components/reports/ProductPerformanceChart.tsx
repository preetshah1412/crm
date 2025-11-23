import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

import type { ProductPerformanceData } from '@/types/report';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

interface ProductPerformanceChartProps {
  data: ProductPerformanceData[];
  limit?: number;
}

export const ProductPerformanceChart = ({ data, limit = 10 }: ProductPerformanceChartProps) => {
  const chartData = data.slice(0, limit).map((item) => ({
    name: item.name.length > 20 ? `${item.name.substring(0, 20)}...` : item.name,
    revenue: item.total_revenue,
    quantity: item.total_quantity_sold,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData} layout="vertical">
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis type="number" />
        <YAxis dataKey="name" type="category" width={150} />
        <Tooltip
          formatter={(value: number, name: string) => {
            if (name === 'revenue') {
              return currencyFormatter.format(value);
            }
            return value;
          }}
        />
        <Legend />
        <Bar dataKey="revenue" fill="#3b82f6" name="Revenue" />
        <Bar dataKey="quantity" fill="#10b981" name="Quantity Sold" />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default ProductPerformanceChart;

