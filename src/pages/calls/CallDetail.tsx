import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Edit, ArrowLeft, Trash2, Phone, Video, ArrowDownLeft, ArrowUpRight, Play } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';

import { useCallDetail, useCalls } from '@/hooks/useCalls';
import CallForm, { type CallFormData } from '@/components/calls/CallForm';
import CallRecorderStub from '@/components/calls/CallRecorderStub';
import { toast } from '@/utils/toast';
import { useAuth } from '@/utils/auth';
import { supabase } from '@/api/supabaseClient';

const formatDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

const CallDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showEditForm, setShowEditForm] = useState(false);
  const [recordingUrl, setRecordingUrl] = useState<string | null>(null);
  const { role } = useAuth();
  const isAdmin = role === 'admin';

  if (!id) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Invalid call ID</p>
      </div>
    );
  }

  const { call, isLoading, error, refetch } = useCallDetail(id);
  const { updateCall, deleteCall } = useCalls();

  // Load recording URL
  useEffect(() => {
    if (call?.recording_path) {
      const loadRecordingUrl = async () => {
        try {
          if (call.recording_path?.startsWith('http://') || call.recording_path?.startsWith('https://')) {
            setRecordingUrl(call.recording_path);
            return;
          }

          const pathParts = call.recording_path.split('/');
          const bucketIndex = pathParts.findIndex((part) => part === 'call-recordings');
          const filePath = bucketIndex !== -1
            ? pathParts.slice(bucketIndex + 1).join('/')
            : call.recording_path;

          const { data, error: urlError } = await supabase.storage
            .from('call-recordings')
            .createSignedUrl(filePath, 3600);

          if (urlError) throw urlError;
          setRecordingUrl(data.signedUrl);
        } catch (err) {
          console.error('Failed to load recording URL:', err);
        }
      };
      void loadRecordingUrl();
    }
  }, [call?.recording_path]);

  const handleUpdateCall = async (data: CallFormData) => {
    if (!call) return;

    try {
      await updateCall.mutateAsync({
        id: call.id,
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
        title: 'Call updated',
        description: 'Call information has been updated.',
      });

      setShowEditForm(false);
    } catch (err) {
      toast.error({
        title: 'Failed to update call',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleDeleteCall = async () => {
    if (!call) return;

    if (!confirm(`Are you sure you want to delete this call? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteCall.mutateAsync(call.id);
      toast.success({
        title: 'Call deleted',
        description: 'Call has been deleted.',
      });
      navigate('/calls');
    } catch (err) {
      toast.error({
        title: 'Failed to delete call',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleRecordingUploaded = async (recordingPath: string) => {
    if (!call) return;

    try {
      await updateCall.mutateAsync({
        id: call.id,
        recording_path: recordingPath,
      });
      toast.success({ title: 'Recording uploaded' });
      void refetch();
    } catch (err) {
      toast.error({
        title: 'Failed to update recording',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleRecordingDeleted = async () => {
    if (!call) return;

    try {
      await updateCall.mutateAsync({
        id: call.id,
        recording_path: null,
      });
      toast.success({ title: 'Recording deleted' });
      setRecordingUrl(null);
      void refetch();
    } catch (err) {
      toast.error({
        title: 'Failed to delete recording',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error || !call) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Error loading call: {error?.message ?? 'Call not found'}</p>
        <Link to="/calls" className="text-brand-600 hover:text-brand-700">
          ← Back to Calls
        </Link>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/calls"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              {call.type === 'meeting' ? (
                <Video className="h-6 w-6 text-purple-600" />
              ) : (
                <Phone className="h-6 w-6 text-blue-600" />
              )}
              <h1 className="text-2xl font-semibold text-slate-900">{call.title ?? 'Untitled Call'}</h1>
            </div>
            <p className="text-sm text-slate-500">
              {format(new Date(call.datetime), 'MMM d, yyyy HH:mm')}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowEditForm(true)}
            className="flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Edit className="h-4 w-4" />
            Edit
          </button>
          <button
            type="button"
            onClick={handleDeleteCall}
            className="flex items-center gap-2 rounded-lg bg-red-500 px-4 py-2 text-sm font-medium text-white hover:bg-red-600"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </button>
        </div>
      </div>

      {/* Edit Form Modal */}
      {showEditForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CallForm
              initialData={call}
              onSubmit={handleUpdateCall}
              onCancel={() => setShowEditForm(false)}
            />
          </div>
        </div>
      )}

      {/* Call Details */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Main Details */}
        <div className="space-y-6 lg:col-span-2">
          {/* Call Information */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Call Information</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="font-medium text-slate-500">Date & Time</dt>
                <dd className="mt-1 text-slate-900">
                  {format(new Date(call.datetime), 'MMMM d, yyyy HH:mm')}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Type</dt>
                <dd className="mt-1">
                  <div className="flex items-center gap-2">
                    {call.type === 'meeting' ? (
                      <Video className="h-4 w-4 text-purple-600" />
                    ) : (
                      <Phone className="h-4 w-4 text-blue-600" />
                    )}
                    <span className="capitalize">{call.type}</span>
                  </div>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Direction</dt>
                <dd className="mt-1">
                  <div className="flex items-center gap-2">
                    {call.direction === 'inbound' ? (
                      <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 text-amber-600" />
                    )}
                    <span className="capitalize">{call.direction}</span>
                  </div>
                </dd>
              </div>
              <div>
                <dt className="font-medium text-slate-500">Duration</dt>
                <dd className="mt-1 text-slate-900">{formatDuration(call.duration_seconds)}</dd>
              </div>
              {call.user && (
                <div>
                  <dt className="font-medium text-slate-500">User</dt>
                  <dd className="mt-1 text-slate-900">{call.user.name ?? call.user.email}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Notes */}
          {call.notes && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Notes</h2>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{call.notes}</p>
            </div>
          )}

          {/* Recording */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Recording</h2>
            <CallRecorderStub
              callId={call.id}
              currentRecordingPath={call.recording_path}
              onRecordingUploaded={handleRecordingUploaded}
              onRecordingDeleted={handleRecordingDeleted}
            />
            {recordingUrl && (
              <div className="mt-4">
                <a
                  href={recordingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 text-brand-600 hover:text-brand-700"
                >
                  <Play className="h-4 w-4" />
                  Play Recording
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Right Column - Related & Timeline */}
        <div className="space-y-6">
          {/* Related */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Related</h2>
            <div className="space-y-3 text-sm">
              {call.lead && (
                <div>
                  <dt className="font-medium text-slate-500 mb-1">Lead</dt>
                  <dd>
                    <Link
                      to={`/leads/${call.lead.id}`}
                      className="text-brand-600 hover:text-brand-700"
                    >
                      {call.lead.contact?.name ?? call.lead.contact?.company ?? 'Unknown'}
                    </Link>
                  </dd>
                </div>
              )}
              {call.opportunity && (
                <div>
                  <dt className="font-medium text-slate-500 mb-1">Opportunity</dt>
                  <dd>
                    <Link
                      to={`/opportunities/${call.opportunity.id}`}
                      className="text-brand-600 hover:text-brand-700"
                    >
                      {call.opportunity.title}
                    </Link>
                  </dd>
                </div>
              )}
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Timeline</h2>
            <div className="space-y-3 text-sm">
              <div>
                <dt className="font-medium text-slate-500">Created</dt>
                <dd className="mt-1 text-slate-600">
                  {format(new Date(call.created_at), 'MMM d, yyyy HH:mm')}
                </dd>
              </div>
              {call.updated_at && (
                <div>
                  <dt className="font-medium text-slate-500">Last Updated</dt>
                  <dd className="mt-1 text-slate-600">
                    {format(new Date(call.updated_at), 'MMM d, yyyy HH:mm')}
                  </dd>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CallDetail;

