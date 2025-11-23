import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

import type { UserActivityData } from '@/types/report';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

interface UserActivityChartProps {
  data: UserActivityData[];
  limit?: number;
}

export const UserActivityChart = ({ data, limit = 10 }: UserActivityChartProps) => {
  const chartData = data.slice(0, limit).map((item) => ({
    name: item.name ?? item.email.split('@')[0],
    revenue: item.total_revenue,
    calls: item.calls_made,
    orders: item.orders_created,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis yAxisId="left" />
        <YAxis yAxisId="right" orientation="right" />
        <Tooltip
          formatter={(value: number, name: string) => {
            if (name === 'revenue') {
              return currencyFormatter.format(value);
            }
            return value;
          }}
        />
        <Legend />
        <Bar yAxisId="left" dataKey="revenue" fill="#3b82f6" name="Revenue" />
        <Bar yAxisId="right" dataKey="calls" fill="#10b981" name="Calls" />
        <Bar yAxisId="right" dataKey="orders" fill="#f59e0b" name="Orders" />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default UserActivityChart;

