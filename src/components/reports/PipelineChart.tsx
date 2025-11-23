import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

import type { PipelineReportData } from '@/types/report';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

interface PipelineChartProps {
  data: PipelineReportData[];
}

export const PipelineChart = ({ data }: PipelineChartProps) => {
  const chartData = data.map((item) => ({
    stage: item.stage,
    'Deal Count': item.deal_count,
    'Total Value': item.total_amount,
  }));

  return (
    <ResponsiveContainer width="100%" height={300}>
      <BarChart data={chartData}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="stage" />
        <YAxis yAxisId="left" />
        <YAxis yAxisId="right" orientation="right" />
        <Tooltip
          formatter={(value: number, name: string) => {
            if (name === 'Total Value') {
              return currencyFormatter.format(value);
            }
            return value;
          }}
        />
        <Legend />
        <Bar yAxisId="left" dataKey="Deal Count" fill="#3b82f6" />
        <Bar yAxisId="right" dataKey="Total Value" fill="#10b981" />
      </BarChart>
    </ResponsiveContainer>
  );
};

export default PipelineChart;

