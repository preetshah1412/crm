import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalendarIcon } from 'lucide-react';
import { format, startOfWeek, addWeeks, subWeeks } from 'date-fns';

import { useCalls } from '@/hooks/useCalls';
import WeeklyCalendar, { WeeklyCalendarMobile } from '@/components/calendar/WeeklyCalendar';
import CallForm, { type CallFormData } from '@/components/calls/CallForm';
import type { Call } from '@/types/call';
import { toast } from '@/utils/toast';

const CalendarPage = () => {
  const navigate = useNavigate();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [showForm, setShowForm] = useState(false);

  // Calculate week range for filtering
  const weekStart = startOfWeek(currentWeek, { weekStartsOn: 1 });
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  const { calls, createCall } = useCalls({
    from: weekStart.toISOString(),
    to: weekEnd.toISOString(),
  });

  const handlePreviousWeek = () => {
    setCurrentWeek(subWeeks(currentWeek, 1));
  };

  const handleNextWeek = () => {
    setCurrentWeek(addWeeks(currentWeek, 1));
  };

  const handleToday = () => {
    setCurrentWeek(new Date());
  };

  const handleCallClick = (call: Call) => {
    navigate(`/calls/${call.id}`);
  };

  const handleCreateCall = async (data: CallFormData) => {
    try {
      const newCall = await createCall.mutateAsync({
        title: data.title,
        datetime: data.datetime,
        duration_seconds: data.duration_minutes * 60,
        type: data.type,
        direction: data.direction,
        lead_id: data.lead_id,
        opportunity_id: data.opportunity_id,
        notes: data.notes,
        recording_path: data.recording_path,
      });

      toast.success({
        title: 'Call scheduled',
        description: `${data.title} has been added to the calendar.`,
      });

      setShowForm(false);
      navigate(`/calls/${newCall.id}`);
    } catch (err) {
      toast.error({
        title: 'Failed to create call',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Calendar</h1>
          <p className="text-sm text-slate-500">Weekly view of scheduled calls and meetings.</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          Schedule Call
        </button>
      </header>

      {/* Week Navigation */}
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handlePreviousWeek}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={handleToday}
            className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Today
          </button>
          <button
            type="button"
            onClick={handleNextWeek}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <CalendarIcon className="h-5 w-5 text-slate-600" />
          <span className="text-sm font-semibold text-slate-900">
            {format(weekStart, 'MMM d')} - {format(addWeeks(weekStart, 1), 'MMM d, yyyy')}
          </span>
        </div>
      </div>

      {/* New Call Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CallForm onSubmit={handleCreateCall} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      {/* Calendar Views */}
      <div className="hidden lg:block">
        <WeeklyCalendar calls={calls} currentWeek={currentWeek} onCallClick={handleCallClick} />
      </div>
      <div className="lg:hidden">
        <WeeklyCalendarMobile calls={calls} currentWeek={currentWeek} onCallClick={handleCallClick} />
      </div>
    </section>
  );
};

export default CalendarPage;

