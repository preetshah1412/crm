import { Link } from 'react-router-dom';
import { Phone, Video, ArrowDownLeft, ArrowUpRight } from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';

import type { Call } from '@/types/call';

interface CallRowProps {
  call: Call;
}

const formatDuration = (seconds: number): string => {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${minutes}:${secs.toString().padStart(2, '0')}`;
};

export const CallRow = ({ call }: CallRowProps) => {
  const leadName = call.lead?.contact?.name ?? call.lead?.contact?.company ?? null;
  const opportunityTitle = call.opportunity?.title ?? null;
  const userName = call.user?.name ?? call.user?.email ?? 'Unknown';

  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3 text-sm text-slate-900">
        {format(new Date(call.datetime), 'MMM d, yyyy HH:mm')}
      </td>
      <td className="py-3">
        <Link
          to={`/calls/${call.id}`}
          className="font-medium text-brand-600 hover:text-brand-700"
        >
          {call.title ?? 'Untitled Call'}
        </Link>
      </td>
      <td className="py-3 text-sm text-slate-600">
        {leadName ? (
          <Link
            to={`/leads/${call.lead_id}`}
            className="text-brand-600 hover:text-brand-700"
          >
            {leadName}
          </Link>
        ) : opportunityTitle ? (
          <Link
            to={`/opportunities/${call.opportunity_id}`}
            className="text-brand-600 hover:text-brand-700"
          >
            {opportunityTitle}
          </Link>
        ) : (
          '—'
        )}
      </td>
      <td className="py-3 text-sm text-slate-600">{userName}</td>
      <td className="py-3">
        <div className="flex items-center gap-2">
          {call.type === 'meeting' ? (
            <Video className="h-4 w-4 text-purple-600" />
          ) : (
            <Phone className="h-4 w-4 text-blue-600" />
          )}
          <span className="text-sm text-slate-600 capitalize">{call.type}</span>
        </div>
      </td>
      <td className="py-3">
        <div className="flex items-center gap-1">
          {call.direction === 'inbound' ? (
            <ArrowDownLeft className="h-4 w-4 text-emerald-600" />
          ) : (
            <ArrowUpRight className="h-4 w-4 text-amber-600" />
          )}
          <span className="text-sm text-slate-600 capitalize">{call.direction}</span>
        </div>
      </td>
      <td className="py-3 text-sm text-slate-600">{formatDuration(call.duration_seconds)}</td>
    </tr>
  );
};

export default CallRow;

