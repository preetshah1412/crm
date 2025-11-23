import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';

import type { RevenueReportData } from '@/types/report';

interface RevenueChartProps {
  data: RevenueReportData[];
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

export const RevenueChart = ({ data }: RevenueChartProps) => {
  const chartData = data.map((item) => ({
    month: format(new Date(item.month), 'MMM yyyy'),
    revenue: item.revenue,
    orders: item.order_count,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="month" />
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
        <Line
          yAxisId="left"
          type="monotone"
          dataKey="revenue"
          stroke="#3b82f6"
          strokeWidth={2}
          name="Revenue"
        />
        <Line
          yAxisId="right"
          type="monotone"
          dataKey="orders"
          stroke="#10b981"
          strokeWidth={2}
          name="Orders"
        />
      </LineChart>
    </ResponsiveContainer>
  );
};

export default RevenueChart;

