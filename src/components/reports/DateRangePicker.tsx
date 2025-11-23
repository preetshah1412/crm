import { useState, useEffect } from 'react';
import { Calendar } from 'lucide-react';
import { format, subDays, startOfYear } from 'date-fns';

import type { DateRange } from '@/types/report';

interface DateRangePickerProps {
  value: DateRange | null;
  onChange: (range: DateRange | null) => void;
}

type Preset = 'last7' | 'last30' | 'last90' | 'ytd' | 'custom';

export const DateRangePicker = ({ value, onChange }: DateRangePickerProps) => {
  const [preset, setPreset] = useState<Preset>('last30');
  const [customFrom, setCustomFrom] = useState<string>('');
  const [customTo, setCustomTo] = useState<string>('');

  const getPresetRange = (presetType: Preset): DateRange | null => {
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    switch (presetType) {
      case 'last7':
        return {
          from: format(subDays(today, 7), 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd'),
        };
      case 'last30':
        return {
          from: format(subDays(today, 30), 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd'),
        };
      case 'last90':
        return {
          from: format(subDays(today, 90), 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd'),
        };
      case 'ytd':
        return {
          from: format(startOfYear(today), 'yyyy-MM-dd'),
          to: format(today, 'yyyy-MM-dd'),
        };
      case 'custom':
        if (customFrom && customTo) {
          return {
            from: customFrom,
            to: customTo,
          };
        }
        return null;
      default:
        return null;
    }
  };

  useEffect(() => {
    if (preset !== 'custom') {
      const range = getPresetRange(preset);
      onChange(range);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [preset]);

  const handlePresetChange = (newPreset: Preset) => {
    setPreset(newPreset);
    if (newPreset !== 'custom') {
      const range = getPresetRange(newPreset);
      onChange(range);
    }
  };

  const handleCustomRangeApply = () => {
    if (customFrom && customTo) {
      const range = getPresetRange('custom');
      onChange(range);
    }
  };

  return (
    <div className="flex items-center gap-3">
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4 text-slate-500" />
        <span className="text-sm font-medium text-slate-700">Date Range:</span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handlePresetChange('last7')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            preset === 'last7'
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Last 7 days
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange('last30')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            preset === 'last30'
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Last 30 days
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange('last90')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            preset === 'last90'
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Last 90 days
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange('ytd')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            preset === 'ytd'
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          YTD
        </button>
        <button
          type="button"
          onClick={() => handlePresetChange('custom')}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
            preset === 'custom'
              ? 'bg-brand-600 text-white'
              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          Custom
        </button>
      </div>

      {preset === 'custom' && (
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={customFrom}
            onChange={(e) => setCustomFrom(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <span className="text-sm text-slate-500">to</span>
          <input
            type="date"
            value={customTo}
            onChange={(e) => setCustomTo(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          <button
            type="button"
            onClick={handleCustomRangeApply}
            disabled={!customFrom || !customTo}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Apply
          </button>
        </div>
      )}
    </div>
  );
};

export default DateRangePicker;

