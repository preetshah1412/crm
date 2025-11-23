import { useMemo } from 'react';
import { format, startOfWeek, addDays, isSameDay, parseISO } from 'date-fns';
import { Phone, Video } from 'lucide-react';
import clsx from 'clsx';

import type { Call } from '@/types/call';

interface WeeklyCalendarProps {
  calls: Call[];
  currentWeek: Date;
  onCallClick: (call: Call) => void;
}

const HOURS = Array.from({ length: 11 }, (_, i) => i + 8); // 8 AM to 6 PM
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const WeeklyCalendar = ({ calls, currentWeek, onCallClick }: WeeklyCalendarProps) => {
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 }); // Monday
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Group calls by day and hour
  const callsByDay = useMemo(() => {
    const grouped: Record<string, Call[]> = {};
    weekDays.forEach((day) => {
      const dayKey = format(day, 'yyyy-MM-dd');
      grouped[dayKey] = calls.filter((call) => {
        const callDate = parseISO(call.datetime);
        return isSameDay(callDate, day);
      });
    });
    return grouped;
  }, [calls, weekDays]);

  const getCallsForHour = (day: Date, hour: number): Call[] => {
    const dayKey = format(day, 'yyyy-MM-dd');
    return (callsByDay[dayKey] ?? []).filter((call) => {
      const callDate = parseISO(call.datetime);
      return callDate.getHours() === hour;
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      {/* Header */}
      <div className="grid grid-cols-8 border-b border-slate-200 bg-slate-50">
        <div className="p-3 text-xs font-semibold uppercase tracking-wide text-slate-600"></div>
        {weekDays.map((day, idx) => (
          <div
            key={idx}
            className={clsx(
              'p-3 text-center border-l border-slate-200',
              isSameDay(day, new Date()) && 'bg-brand-50'
            )}
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {DAYS[idx]}
            </p>
            <p className="text-sm font-semibold text-slate-900">{format(day, 'd')}</p>
          </div>
        ))}
      </div>

      {/* Time slots */}
      <div className="overflow-y-auto max-h-[600px]">
        {HOURS.map((hour) => (
          <div key={hour} className="grid grid-cols-8 border-b border-slate-100">
            <div className="p-2 text-xs text-slate-500 text-right pr-4">
              {hour.toString().padStart(2, '0')}:00
            </div>
            {weekDays.map((day, dayIdx) => {
              const hourCalls = getCallsForHour(day, hour);
              return (
                <div
                  key={dayIdx}
                  className={clsx(
                    'p-1 border-l border-slate-100 min-h-[60px]',
                    isSameDay(day, new Date()) && 'bg-brand-50/30'
                  )}
                >
                  {hourCalls.map((call) => (
                    <button
                      key={call.id}
                      type="button"
                      onClick={() => onCallClick(call)}
                      className={clsx(
                        'w-full p-2 rounded text-left text-xs mb-1 transition-colors',
                        call.type === 'meeting'
                          ? 'bg-purple-100 text-purple-900 hover:bg-purple-200'
                          : 'bg-blue-100 text-blue-900 hover:bg-blue-200'
                      )}
                      title={call.title ?? 'Untitled Call'}
                    >
                      <div className="flex items-center gap-1 mb-1">
                        {call.type === 'meeting' ? (
                          <Video className="h-3 w-3" />
                        ) : (
                          <Phone className="h-3 w-3" />
                        )}
                        <span className="font-semibold truncate">
                          {call.title ?? 'Untitled Call'}
                        </span>
                      </div>
                      {call.lead?.contact?.name && (
                        <p className="text-xs text-slate-600 truncate">
                          {call.lead.contact.name}
                        </p>
                      )}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};

// Mobile view: Stacked list per day
export const WeeklyCalendarMobile = ({ calls, currentWeek, onCallClick }: WeeklyCalendarProps) => {
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  const callsByDay = useMemo(() => {
    const grouped: Record<string, Call[]> = {};
    weekDays.forEach((day) => {
      const dayKey = format(day, 'yyyy-MM-dd');
      grouped[dayKey] = calls
        .filter((call) => {
          const callDate = parseISO(call.datetime);
          return isSameDay(callDate, day);
        })
        .sort((a, b) => parseISO(a.datetime).getTime() - parseISO(b.datetime).getTime());
    });
    return grouped;
  }, [calls, weekDays]);

  return (
    <div className="space-y-4">
      {weekDays.map((day) => {
        const dayKey = format(day, 'yyyy-MM-dd');
        const dayCalls = callsByDay[dayKey] ?? [];
        return (
          <div key={dayKey} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              {format(day, 'EEEE, MMM d')}
            </h3>
            {dayCalls.length === 0 ? (
              <p className="text-sm text-slate-500">No calls scheduled</p>
            ) : (
              <div className="space-y-2">
                {dayCalls.map((call) => (
                  <button
                    key={call.id}
                    type="button"
                    onClick={() => onCallClick(call)}
                    className={clsx(
                      'w-full p-3 rounded-lg text-left transition-colors',
                      call.type === 'meeting'
                        ? 'bg-purple-100 text-purple-900 hover:bg-purple-200'
                        : 'bg-blue-100 text-blue-900 hover:bg-blue-200'
                    )}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      {call.type === 'meeting' ? (
                        <Video className="h-4 w-4" />
                      ) : (
                        <Phone className="h-4 w-4" />
                      )}
                      <span className="font-semibold">{call.title ?? 'Untitled Call'}</span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {format(parseISO(call.datetime), 'HH:mm')}
                      {call.lead?.contact?.name && ` • ${call.lead.contact.name}`}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default WeeklyCalendar;

