import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell } from 'recharts';

import type { LeadFunnelData } from '@/types/report';

interface LeadFunnelChartProps {
  data: LeadFunnelData[];
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

export const LeadFunnelChart = ({ data }: LeadFunnelChartProps) => {
  const chartData = data.map((item) => ({
    status: item.status,
    'Lead Count': item.lead_count,
    'Opportunities': item.opportunities_created,
    'Orders': item.orders_created,
    'Conversion %': item.conversion_to_order_pct,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="status" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="Lead Count" fill="#3b82f6" />
        <Bar dataKey="Opportunities" fill="#10b981" />
        <Bar dataKey="Orders" fill="#f59e0b" />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default LeadFunnelChart;

