import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Edit, ArrowLeft, Calendar, Phone, Mail, Building, MapPin } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';

import { useLeadDetail } from '@/hooks/useLeadDetail';
import LeadForm, { type LeadFormData } from '@/components/leads/LeadForm';
import UploadAttachment from '@/components/leads/UploadAttachment';
import AttachmentsList from '@/components/leads/AttachmentsList';
import { toast } from '@/utils/toast';

const statusColors: Record<string, string> = {
  new: 'bg-slate-100 text-slate-700',
  contacted: 'bg-blue-100 text-blue-700',
  qualified: 'bg-purple-100 text-purple-700',
  proposal: 'bg-amber-100 text-amber-700',
  won: 'bg-emerald-100 text-emerald-700',
  lost: 'bg-red-100 text-red-700',
};

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const LeadDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showEditForm, setShowEditForm] = useState(false);

  if (!id) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Invalid lead ID</p>
      </div>
    );
  }

  const { leadDetail, isLoading, error, updateLead, addAttachment, deleteAttachment } = useLeadDetail(id);

  const handleUpdateLead = async (data: LeadFormData) => {
    if (!leadDetail) return;

    try {
      await updateLead.mutateAsync({
        id: leadDetail.id,
        name: data.name,
        email: data.email,
        phone: data.phone,
        city: data.city,
        company: data.company,
        status: data.status,
        source: data.source,
        notes: data.notes,
      });
      toast.success({ title: 'Lead updated', description: 'Lead information has been updated.' });
      setShowEditForm(false);
    } catch (err) {
      toast.error({
        title: 'Failed to update lead',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleUploadAttachment = async (file: File) => {
    await addAttachment.mutateAsync({ leadId: id, file });
  };

  const handleDeleteAttachment = async (attachmentId: string, filePath: string) => {
    await deleteAttachment.mutateAsync({ attachmentId, filePath });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200" />
        <div className="h-96 animate-pulse rounded-xl bg-slate-200" />
      </div>
    );
  }

  if (error || !leadDetail) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Error loading lead: {error?.message ?? 'Lead not found'}</p>
        <Link to="/leads" className="text-brand-600 hover:text-brand-700">
          ← Back to Leads
        </Link>
      </div>
    );
  }

  const contact = leadDetail.contact;
  const name = contact?.name ?? 'Unknown contact';
  const email = contact?.email;
  const phone = contact?.phone;
  const city = contact?.city;
  const company = contact?.company;

  return (
    <section className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            to="/leads"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-semibold text-slate-900">{name}</h1>
              <span
                className={clsx(
                  'rounded-full px-3 py-1 text-xs font-semibold',
                  statusColors[leadDetail.status] ?? statusColors.new
                )}
              >
                {leadDetail.status}
              </span>
            </div>
            <div className="flex items-center gap-4 text-sm text-slate-500">
              {city && (
                <div className="flex items-center gap-1">
                  <MapPin className="h-4 w-4" />
                  {city}
                </div>
              )}
              {company && (
                <div className="flex items-center gap-1">
                  <Building className="h-4 w-4" />
                  {company}
                </div>
              )}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setShowEditForm(true)}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
        >
          <Edit className="h-4 w-4" />
          Edit Lead
        </button>
      </div>

      {/* Edit Form Modal */}
      {showEditForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <LeadForm
              onSubmit={handleUpdateLead}
              onCancel={() => setShowEditForm(false)}
              initialData={{
                name: contact?.name ?? '',
                email: contact?.email ?? '',
                phone: contact?.phone ?? '',
                city: contact?.city ?? '',
                company: contact?.company ?? '',
                status: leadDetail.status,
                source: leadDetail.source ?? '',
                type: contact?.type ?? 'customer',
                notes: leadDetail.notes ?? '',
              }}
            />
          </div>
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Contact Info & Notes */}
        <div className="space-y-6 lg:col-span-2">
          {/* Contact Information */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Contact Information</h2>
            <dl className="space-y-3">
              {email && (
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Email</dt>
                    <dd className="text-sm text-slate-900">
                      <a href={`mailto:${email}`} className="text-brand-600 hover:text-brand-700">
                        {email}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
              {phone && (
                <div className="flex items-start gap-3">
                  <Phone className="h-5 w-5 text-slate-400 mt-0.5" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Phone</dt>
                    <dd className="text-sm text-slate-900">
                      <a href={`tel:${phone}`} className="text-brand-600 hover:text-brand-700">
                        {phone}
                      </a>
                    </dd>
                  </div>
                </div>
              )}
              {leadDetail.source && (
                <div className="flex items-start gap-3">
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Source</dt>
                    <dd className="text-sm text-slate-900">{leadDetail.source}</dd>
                  </div>
                </div>
              )}
            </dl>
          </div>

          {/* Notes */}
          {leadDetail.notes && (
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900 mb-4">Notes</h2>
              <p className="text-sm text-slate-700 whitespace-pre-wrap">{leadDetail.notes}</p>
            </div>
          )}

          {/* Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Timeline</h2>
            <ul className="space-y-4">
              {leadDetail.timeline && leadDetail.timeline.length > 0 ? (
                leadDetail.timeline.map((entry) => (
                  <li key={entry.id} className="flex gap-4">
                    <div className="flex-shrink-0">
                      <div className="h-2 w-2 rounded-full bg-brand-600 mt-2" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-900">{entry.title}</p>
                      {entry.description && (
                        <p className="text-xs text-slate-600 mt-1">{entry.description}</p>
                      )}
                      <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                        <Calendar className="h-3 w-3" />
                        {format(new Date(entry.datetime), 'MMM d, yyyy h:mm a')}
                        {entry.userName && <span>• {entry.userName}</span>}
                      </div>
                    </div>
                  </li>
                ))
              ) : (
                <li className="text-sm text-slate-500">No timeline events yet</li>
              )}
            </ul>
          </div>

          {/* Attachments */}
          <div className="space-y-4">
            <AttachmentsList
              attachments={leadDetail.attachments || []}
              leadId={id}
              onDelete={handleDeleteAttachment}
            />
            <UploadAttachment leadId={id} onUpload={handleUploadAttachment} />
          </div>
        </div>

        {/* Right Column - Related Info */}
        <div className="space-y-6">
          {/* Related Opportunities */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Related Opportunities</h2>
            {leadDetail.projects && leadDetail.projects.length > 0 ? (
              <ul className="space-y-3">
                {leadDetail.projects.map((opp) => (
                  <li key={opp.id} className="pb-3 border-b border-slate-100 last:border-0">
                    <Link
                      to={`/opportunities/${opp.id}`}
                      className="text-sm font-medium text-brand-600 hover:text-brand-700"
                    >
                      {opp.title}
                    </Link>
                    <div className="flex items-center justify-between mt-1">
                      <span className="text-xs text-slate-500">{opp.status}</span>
                      {opp.total_amount !== undefined && opp.total_amount > 0 && (
                        <span className="text-xs font-medium text-slate-700">
                          {currencyFormatter.format(opp.total_amount)}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-slate-500">No related opportunities</p>
            )}
          </div>

          {/* Metadata */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900 mb-4">Details</h2>
            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Created</dt>
                <dd className="text-slate-900">
                  {format(new Date(leadDetail.created_at), 'MMM d, yyyy h:mm a')}
                </dd>
              </div>
              {leadDetail.updated_at && leadDetail.updated_at !== leadDetail.created_at && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Last Updated</dt>
                  <dd className="text-slate-900">
                    {format(new Date(leadDetail.updated_at), 'MMM d, yyyy h:mm a')}
                  </dd>
                </div>
              )}
              {contact?.type && (
                <div>
                  <dt className="text-xs font-medium text-slate-500">Type</dt>
                  <dd className="text-slate-900 capitalize">{contact.type}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LeadDetail;

