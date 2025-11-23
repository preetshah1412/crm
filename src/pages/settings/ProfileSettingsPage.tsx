import { useCurrentUser } from '@/hooks/useCurrentUser';
import ProfileForm from '@/components/settings/ProfileForm';
import { toast } from '@/utils/toast';

const ProfileSettingsPage = () => {
  const { profile, isLoading, error, updateProfile } = useCurrentUser();

  const handleUpdateProfile = async (data: Parameters<typeof updateProfile.mutateAsync>[0]) => {
    try {
      await updateProfile.mutateAsync(data);
      toast.success({
        title: 'Profile updated',
        description: 'Your profile has been updated successfully.',
      });
    } catch (err) {
      toast.error({
        title: 'Failed to update profile',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
      throw err;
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

  if (error || !profile) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Error loading profile: {error?.message ?? 'Profile not found'}</p>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Profile Settings</h1>
        <p className="text-sm text-slate-500">Manage your personal information and profile picture.</p>
      </header>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <ProfileForm profile={profile} onSubmit={handleUpdateProfile} />
      </div>
    </section>
  );
};

export default ProfileSettingsPage;

