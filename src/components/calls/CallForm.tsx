import { useState, useEffect } from 'react';
import { Calendar, Clock, Phone, Video, ArrowDownLeft, ArrowUpRight } from 'lucide-react';

import type { Call, CallType, CallDirection } from '@/types/call';
import { useLeads } from '@/hooks/useLeads';
import { useOpportunities } from '@/hooks/useOpportunities';
import CallRecorderStub from './CallRecorderStub';

interface CallFormProps {
  onSubmit: (data: CallFormData) => Promise<void>;
  onCancel?: () => void;
  initialData?: Partial<Call>;
  leadId?: string | null;
  opportunityId?: string | null;
}

export interface CallFormData {
  title: string;
  datetime: string;
  duration_minutes: number;
  type: CallType;
  direction: CallDirection;
  lead_id?: string | null;
  opportunity_id?: string | null;
  notes?: string | null;
  recording_path?: string | null;
}

export const CallForm = ({
  onSubmit,
  onCancel,
  initialData,
  leadId,
  opportunityId,
}: CallFormProps) => {
  const { leads } = useLeads({});
  const { opportunities } = useOpportunities();

  const [formData, setFormData] = useState<CallFormData>({
    title: initialData?.title ?? '',
    datetime: initialData?.datetime
      ? new Date(initialData.datetime).toISOString().slice(0, 16)
      : new Date().toISOString().slice(0, 16),
    duration_minutes: initialData?.duration_seconds ? Math.floor(initialData.duration_seconds / 60) : 0,
    type: initialData?.type ?? 'call',
    direction: initialData?.direction ?? 'outbound',
    lead_id: leadId ?? initialData?.lead_id ?? null,
    opportunity_id: opportunityId ?? initialData?.opportunity_id ?? null,
    notes: initialData?.notes ?? '',
    recording_path: initialData?.recording_path ?? null,
  });

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setFormData({
        title: initialData.title ?? '',
        datetime: initialData.datetime
          ? new Date(initialData.datetime).toISOString().slice(0, 16)
          : new Date().toISOString().slice(0, 16),
        duration_minutes: initialData.duration_seconds ? Math.floor(initialData.duration_seconds / 60) : 0,
        type: initialData.type ?? 'call',
        direction: initialData.direction ?? 'outbound',
        lead_id: initialData.lead_id ?? null,
        opportunity_id: initialData.opportunity_id ?? null,
        notes: initialData.notes ?? '',
        recording_path: initialData.recording_path ?? null,
      });
    }
  }, [initialData]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.title.trim()) {
      newErrors.title = 'Title is required';
    }

    if (!formData.datetime) {
      newErrors.datetime = 'Date and time is required';
    }

    if (formData.duration_minutes < 0) {
      newErrors.duration_minutes = 'Duration must be greater than or equal to 0';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!validate()) {
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        title: formData.title,
        datetime: new Date(formData.datetime).toISOString(),
        duration_minutes: formData.duration_minutes,
        type: formData.type,
        direction: formData.direction,
        lead_id: formData.lead_id,
        opportunity_id: formData.opportunity_id,
        notes: formData.notes,
        recording_path: formData.recording_path,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: name === 'duration_minutes' ? Number(value) || 0 : value,
    }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleRecordingUploaded = (recordingPath: string) => {
    setFormData((prev) => ({ ...prev, recording_path: recordingPath }));
  };

  const handleRecordingDeleted = () => {
    setFormData((prev) => ({ ...prev, recording_path: null }));
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
      <h2 className="text-xl font-semibold text-slate-900 mb-4">
        {initialData?.id ? 'Edit Call' : 'New Call / Meeting'}
      </h2>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Title */}
        <div>
          <label htmlFor="title" className="block text-sm font-medium text-slate-700 mb-1">
            Title <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder="Call with customer..."
          />
          {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
        </div>

        {/* Date & Time */}
        <div>
          <label htmlFor="datetime" className="block text-sm font-medium text-slate-700 mb-1">
            Date & Time <span className="text-red-500">*</span>
          </label>
          <input
            type="datetime-local"
            id="datetime"
            name="datetime"
            value={formData.datetime}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          {errors.datetime && <p className="mt-1 text-sm text-red-600">{errors.datetime}</p>}
        </div>

        {/* Type and Direction */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="type" className="block text-sm font-medium text-slate-700 mb-1">
              Type
            </label>
            <div className="relative">
              {formData.type === 'meeting' ? (
                <Video className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-600" />
              ) : (
                <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-600" />
              )}
              <select
                id="type"
                name="type"
                value={formData.type}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="call">Call</option>
                <option value="meeting">Meeting</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="direction" className="block text-sm font-medium text-slate-700 mb-1">
              Direction
            </label>
            <div className="relative">
              {formData.direction === 'inbound' ? (
                <ArrowDownLeft className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
              ) : (
                <ArrowUpRight className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-amber-600" />
              )}
              <select
                id="direction"
                name="direction"
                value={formData.direction}
                onChange={handleChange}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="outbound">Outbound</option>
                <option value="inbound">Inbound</option>
              </select>
            </div>
          </div>
        </div>

        {/* Duration */}
        <div>
          <label htmlFor="duration_minutes" className="block text-sm font-medium text-slate-700 mb-1">
            Duration (minutes)
          </label>
          <input
            type="number"
            id="duration_minutes"
            name="duration_minutes"
            min="0"
            value={formData.duration_minutes}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          />
          {errors.duration_minutes && (
            <p className="mt-1 text-sm text-red-600">{errors.duration_minutes}</p>
          )}
        </div>

        {/* Lead */}
        <div>
          <label htmlFor="lead_id" className="block text-sm font-medium text-slate-700 mb-1">
            Lead
          </label>
          <select
            id="lead_id"
            name="lead_id"
            value={formData.lead_id ?? ''}
            onChange={(e) => setFormData((prev) => ({ ...prev, lead_id: e.target.value || null }))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="">Select Lead</option>
            {leads.map((lead) => (
              <option key={lead.id} value={lead.id}>
                {lead.contact?.name ?? lead.contact?.company ?? 'Unknown'}
              </option>
            ))}
          </select>
        </div>

        {/* Opportunity */}
        <div>
          <label htmlFor="opportunity_id" className="block text-sm font-medium text-slate-700 mb-1">
            Opportunity
          </label>
          <select
            id="opportunity_id"
            name="opportunity_id"
            value={formData.opportunity_id ?? ''}
            onChange={(e) =>
              setFormData((prev) => ({ ...prev, opportunity_id: e.target.value || null }))
            }
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          >
            <option value="">Select Opportunity</option>
            {opportunities.map((opp) => (
              <option key={opp.id} value={opp.id}>
                {opp.title}
              </option>
            ))}
          </select>
        </div>

        {/* Notes */}
        <div>
          <label htmlFor="notes" className="block text-sm font-medium text-slate-700 mb-1">
            Notes
          </label>
          <textarea
            id="notes"
            name="notes"
            value={formData.notes ?? ''}
            onChange={handleChange}
            rows={4}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            placeholder="Call notes, outcomes, next steps..."
          />
        </div>

        {/* Recording */}
        {initialData?.id && (
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Recording</label>
            <CallRecorderStub
              callId={initialData.id}
              currentRecordingPath={formData.recording_path}
              onRecordingUploaded={handleRecordingUploaded}
              onRecordingDeleted={handleRecordingDeleted}
            />
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-3 pt-4">
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          )}
          <button
            type="submit"
            disabled={isSubmitting || !formData.title.trim() || !formData.datetime}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? 'Saving...' : initialData?.id ? 'Update Call' : 'Create Call'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CallForm;

