import { Edit, Trash2, UserCheck, UserX } from 'lucide-react';
import clsx from 'clsx';

import type { User } from '@/types/user';

interface UserRowProps {
  user: User;
  onEdit: (user: User) => void;
  onDelete: (user: User) => void;
  onToggleDisabled: (user: User) => void;
}

export const UserRow = ({ user, onEdit, onDelete, onToggleDisabled }: UserRowProps) => {
  return (
    <tr className="border-t border-slate-100 hover:bg-slate-50">
      <td className="py-3">
        <div className="flex items-center gap-3">
          {user.avatar_url ? (
            <img
              src={user.avatar_url}
              alt={user.name}
              className="h-10 w-10 rounded-full object-cover"
            />
          ) : (
            <div className="h-10 w-10 rounded-full bg-slate-200 flex items-center justify-center">
              <span className="text-sm font-semibold text-slate-600">
                {user.name.charAt(0).toUpperCase()}
              </span>
            </div>
          )}
          <div>
            <p className="font-medium text-slate-900">{user.name}</p>
            <p className="text-sm text-slate-500">{user.email}</p>
          </div>
        </div>
      </td>
      <td className="py-3">
        <span
          className={clsx(
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
            user.role === 'admin'
              ? 'bg-purple-100 text-purple-700'
              : 'bg-blue-100 text-blue-700'
          )}
        >
          {user.role}
        </span>
      </td>
      <td className="py-3 text-sm text-slate-600">{user.phone ?? '—'}</td>
      <td className="py-3">
        <span
          className={clsx(
            'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold',
            user.disabled ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
          )}
        >
          {user.disabled ? 'Disabled' : 'Active'}
        </span>
      </td>
      <td className="py-3 text-sm text-slate-600">
        {new Date(user.created_at).toLocaleDateString('en-IN')}
      </td>
      <td className="py-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleDisabled(user)}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title={user.disabled ? 'Enable user' : 'Disable user'}
          >
            {user.disabled ? (
              <UserCheck className="h-4 w-4" />
            ) : (
              <UserX className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onEdit(user)}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
            title="Edit user"
          >
            <Edit className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(user)}
            className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
            title="Delete user"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </td>
    </tr>
  );
};

export default UserRow;

