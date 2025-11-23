import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts';

import type { PipelineStageMetric } from '@/hooks/useDashboardMetrics';

interface ChartPipelineProps {
  data: PipelineStageMetric[];
}

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 1,
});

const ChartPipeline = ({ data }: ChartPipelineProps) => {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-slate-900">Pipeline by Stage</h3>
          <p className="text-sm text-slate-500">Deal count and value across each stage.</p>
        </div>
      </header>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} className="text-xs">
            <XAxis dataKey="stage" stroke="#94a3b8" tick={{ fill: '#94a3b8', fontSize: 12 }} />
            <YAxis
              stroke="#94a3b8"
              tick={{ fill: '#94a3b8', fontSize: 12 }}
              tickFormatter={(value) => currencyFormatter.format(value).replace('₹', '')}
            />
            <Tooltip
              cursor={{ fill: 'rgba(14,165,233,0.08)' }}
              formatter={(value: number, name) => {
                if (name === 'deal_count') {
                  return [value, 'Deals'];
                }
                return [currencyFormatter.format(value), 'Value'];
              }}
            />
            <Bar dataKey="total_amount" fill="#0ea5e9" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ChartPipeline;
