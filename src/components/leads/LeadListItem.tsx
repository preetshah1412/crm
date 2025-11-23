import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import clsx from 'clsx';

import type { LeadRecord } from '@/types/lead';

interface LeadListItemProps {
  lead: LeadRecord;
}

const statusColors: Record<LeadRecord['status'], string> = {
  new: 'bg-slate-100 text-slate-700',
  contacted: 'bg-blue-100 text-blue-700',
  qualified: 'bg-purple-100 text-purple-700',
  proposal: 'bg-amber-100 text-amber-700',
  won: 'bg-emerald-100 text-emerald-700',
  lost: 'bg-red-100 text-red-700',
};

export const LeadListItem = ({ lead }: LeadListItemProps) => {
  const contact = lead.contact;
  const name = contact?.name ?? 'Unknown contact';
  const email = contact?.email;
  const phone = contact?.phone;
  const city = contact?.city;
  const company = contact?.company;

  return (
    <Link
      to={`/leads/${lead.id}`}
      className="block rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition-shadow hover:shadow-md"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="text-lg font-semibold text-slate-900 truncate">{name}</h3>
            <span
              className={clsx(
                'rounded-full px-2 py-1 text-xs font-semibold whitespace-nowrap',
                statusColors[lead.status] ?? statusColors.new
              )}
            >
              {lead.status}
            </span>
          </div>

          <div className="space-y-1 text-sm text-slate-600">
            {(email || phone) && (
              <div className="flex items-center gap-2">
                {email && <span>{email}</span>}
                {email && phone && <span className="text-slate-300">•</span>}
                {phone && <span>{phone}</span>}
              </div>
            )}

            {(city || company) && (
              <div className="flex items-center gap-2 text-slate-500">
                {city && <span>{city}</span>}
                {city && company && <span className="text-slate-300">•</span>}
                {company && <span>{company}</span>}
              </div>
            )}
          </div>
        </div>

        <div className="text-right">
          <time className="text-xs text-slate-500 whitespace-nowrap">
            {format(new Date(lead.created_at), 'MMM d, yyyy')}
          </time>
        </div>
      </div>
    </Link>
  );
};

export default LeadListItem;

