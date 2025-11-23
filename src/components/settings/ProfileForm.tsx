import { useState, useEffect } from 'react';

import type { UserProfile, UserProfileUpdateInput } from '@/types/user';
import AvatarUploader from './AvatarUploader';

interface ProfileFormProps {
  profile: UserProfile;
  onSubmit: (data: UserProfileUpdateInput) => Promise<void>;
  onCancel?: () => void;
}

export const ProfileForm = ({ profile, onSubmit, onCancel }: ProfileFormProps) => {
  const [formData, setFormData] = useState({
    name: profile.name,
    phone: profile.phone ?? '',
  });
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setFormData({
      name: profile.name,
      phone: profile.phone ?? '',
    });
    setAvatarUrl(profile.avatar_url);
  }, [profile]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.name.trim()) {
      newErrors.name = 'Name is required';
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
        name: formData.name,
        phone: formData.phone.trim() || null,
        avatar_url: avatarUrl,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const handleAvatarUploaded = (url: string) => {
    setAvatarUrl(url);
  };

  const handleAvatarDeleted = () => {
    setAvatarUrl(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Avatar Upload */}
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Profile Picture</label>
        <AvatarUploader
          userId={profile.id}
          currentAvatarUrl={avatarUrl}
          onAvatarUploaded={handleAvatarUploaded}
          onAvatarDeleted={handleAvatarDeleted}
        />
      </div>

      {/* Name */}
      <div>
        <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
          Name <span className="text-red-500">*</span>
        </label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleChange}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
        />
        {errors.name && <p className="mt-1 text-sm text-red-600">{errors.name}</p>}
      </div>

      {/* Email (read-only) */}
      <div>
        <label htmlFor="email" className="block text-sm font-medium text-slate-700 mb-1">
          Email
        </label>
        <input
          type="email"
          id="email"
          value={profile.email}
          disabled
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
        />
        <p className="mt-1 text-xs text-slate-500">Email cannot be changed</p>
      </div>

      {/* Phone */}
      <div>
        <label htmlFor="phone" className="block text-sm font-medium text-slate-700 mb-1">
          Phone
        </label>
        <input
          type="tel"
          id="phone"
          name="phone"
          value={formData.phone}
          onChange={handleChange}
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
          placeholder="+91 1234567890"
        />
      </div>

      {/* Role (read-only) */}
      <div>
        <label htmlFor="role" className="block text-sm font-medium text-slate-700 mb-1">
          Role
        </label>
        <input
          type="text"
          id="role"
          value={profile.role.charAt(0).toUpperCase() + profile.role.slice(1)}
          disabled
          className="w-full rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-500 cursor-not-allowed"
        />
        <p className="mt-1 text-xs text-slate-500">Role cannot be changed</p>
      </div>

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
          disabled={isSubmitting || !formData.name.trim()}
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isSubmitting ? 'Saving...' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
};

export default ProfileForm;

