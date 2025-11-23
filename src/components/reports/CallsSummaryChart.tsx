import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

import type { CallsSummaryData } from '@/types/report';

interface CallsSummaryChartProps {
  data: CallsSummaryData[];
  limit?: number;
}

export const CallsSummaryChart = ({ data, limit = 10 }: CallsSummaryChartProps) => {
  const chartData = data.slice(0, limit).map((item) => ({
    name: item.user_name ?? item.user_email.split('@')[0],
    calls: item.calls_count,
    meetings: item.meetings_count,
    inbound: item.inbound_count,
    outbound: item.outbound_count,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar dataKey="calls" fill="#3b82f6" name="Calls" />
        <Bar dataKey="meetings" fill="#8b5cf6" name="Meetings" />
        <Bar dataKey="inbound" fill="#10b981" name="Inbound" />
        <Bar dataKey="outbound" fill="#f59e0b" name="Outbound" />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default CallsSummaryChart;

