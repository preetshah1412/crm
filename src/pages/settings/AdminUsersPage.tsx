import { useState } from 'react';
import { Plus, Search } from 'lucide-react';

import { useUsers } from '@/hooks/useUsers';
import type { User, UserCreateInput, UserUpdateInput } from '@/types/user';
import UserRow from '@/components/settings/UserRow';
import UserForm from '@/components/settings/UserForm';
import { toast } from '@/utils/toast';

const AdminUsersPage = () => {
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('');
  const [showForm, setShowForm] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);

  const filters = {
    ...(search.trim() ? { search: search.trim() } : {}),
    ...(roleFilter ? { role: roleFilter } : {}),
  };

  const { users, isLoading, error, createUser, updateUser, deleteUser } = useUsers(filters);

  const handleCreateUser = async (data: UserCreateInput | UserUpdateInput) => {
    try {
      if ('id' in data) {
        await updateUser.mutateAsync(data as UserUpdateInput);
        toast.success({
          title: 'User updated',
          description: 'User information has been updated.',
        });
      } else {
        await createUser.mutateAsync(data as UserCreateInput);
        toast.success({
          title: 'User created',
          description: 'New user has been created successfully.',
        });
      }
      setShowForm(false);
      setEditingUser(null);
    } catch (err) {
      toast.error({
        title: 'Failed to save user',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
      throw err;
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setShowForm(true);
  };

  const handleDeleteUser = async (user: User) => {
    if (!confirm(`Are you sure you want to delete user "${user.name}"? This will disable their account.`)) {
      return;
    }

    try {
      await deleteUser.mutateAsync(user.id);
      toast.success({
        title: 'User deleted',
        description: `${user.name} has been disabled.`,
      });
    } catch (err) {
      toast.error({
        title: 'Failed to delete user',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  const handleToggleDisabled = async (user: User) => {
    try {
      await updateUser.mutateAsync({
        id: user.id,
        disabled: !user.disabled,
      });
      toast.success({
        title: user.disabled ? 'User enabled' : 'User disabled',
        description: `${user.name} has been ${user.disabled ? 'enabled' : 'disabled'}.`,
      });
    } catch (err) {
      toast.error({
        title: 'Failed to update user',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">User Management</h1>
          <p className="text-sm text-slate-500">Manage users, roles, and permissions.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            setEditingUser(null);
            setShowForm(true);
          }}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          <Plus className="h-4 w-4" />
          New User
        </button>
      </header>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label htmlFor="search" className="sr-only">
              Search users
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                id="search"
                placeholder="Search by name or email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-slate-300 pl-10 pr-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>
          <div>
            <label htmlFor="role-filter" className="block text-sm font-medium text-slate-700 mb-1">
              Role
            </label>
            <select
              id="role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            >
              <option value="">All Roles</option>
              <option value="admin">Admin</option>
              <option value="sales">Sales</option>
            </select>
          </div>
        </div>
      </div>

      {/* User Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-6 shadow-lg">
            <UserForm
              onSubmit={handleCreateUser}
              onCancel={() => {
                setShowForm(false);
                setEditingUser(null);
              }}
              initialData={editingUser ?? undefined}
            />
          </div>
        </div>
      )}

      {/* Users Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-sm">
        {isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading users...</div>
        )}

        {error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading users</p>
            <p className="mt-1 text-xs text-slate-500">{error.message}</p>
          </div>
        )}

        {!isLoading && !error && users.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">No users found.</p>
          </div>
        )}

        {!isLoading && !error && users.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="users-table">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50">
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    User
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Role
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Phone
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Created
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-slate-600">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <UserRow
                    key={user.id}
                    user={user}
                    onEdit={handleEditUser}
                    onDelete={handleDeleteUser}
                    onToggleDisabled={handleToggleDisabled}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export default AdminUsersPage;

