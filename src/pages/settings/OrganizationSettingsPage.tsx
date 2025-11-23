import { useState, useEffect } from 'react';
import { Upload, X, Building2 } from 'lucide-react';

import { useOrganization } from '@/hooks/useOrganization';
import { supabase } from '@/api/supabaseClient';
import { toast } from '@/utils/toast';
import type { OrganizationUpdateInput } from '@/types/organization';

const OrganizationSettingsPage = () => {
  const { organization, isLoading, error, updateOrganization } = useOrganization();
  const [formData, setFormData] = useState({
    name: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    gstin: '',
  });
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name,
        address: organization.address ?? '',
        city: organization.city ?? '',
        state: organization.state ?? '',
        pincode: organization.pincode ?? '',
        gstin: organization.gstin ?? '',
      });
      setLogoUrl(organization.logo_url);
    }
  }, [organization]);

  const handleLogoUpload = async (file: File) => {
    setIsUploadingLogo(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `logo-${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('organization-logos')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: publicUrlData } = supabase.storage
        .from('organization-logos')
        .getPublicUrl(filePath);

      setLogoUrl(publicUrlData.publicUrl);
      toast.success({
        title: 'Logo uploaded',
        description: 'Organization logo has been updated.',
      });
    } catch (err) {
      toast.error({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Failed to upload logo',
      });
    } finally {
      setIsUploadingLogo(false);
    }
  };

  const handleLogoDelete = async () => {
    if (!logoUrl) return;

    try {
      const urlParts = logoUrl.split('/');
      const bucketIndex = urlParts.findIndex((part) => part === 'organization-logos');
      if (bucketIndex !== -1) {
        const filePath = urlParts.slice(bucketIndex + 1).join('/');
        await supabase.storage.from('organization-logos').remove([filePath]);
      }
      setLogoUrl(null);
      toast.success({
        title: 'Logo deleted',
        description: 'Organization logo has been removed.',
      });
    } catch (err) {
      toast.error({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Failed to delete logo',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);

    try {
      const updateData: OrganizationUpdateInput = {
        name: formData.name,
        address: formData.address.trim() || null,
        city: formData.city.trim() || null,
        state: formData.state.trim() || null,
        pincode: formData.pincode.trim() || null,
        gstin: formData.gstin.trim() || null,
        logo_url: logoUrl,
      };

      await updateOrganization.mutateAsync(updateData);
      toast.success({
        title: 'Organization updated',
        description: 'Organization settings have been saved.',
      });
    } catch (err) {
      toast.error({
        title: 'Failed to save',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    } finally {
      setIsSaving(false);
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

  if (error) {
    return (
      <div className="space-y-4">
        <p className="text-red-600">Error loading organization: {error.message}</p>
      </div>
    );
  }

  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Organization Settings</h1>
        <p className="text-sm text-slate-500">Manage your company information and branding.</p>
      </header>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Logo */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">Company Logo</label>
            {logoUrl ? (
              <div className="relative inline-block">
                <div className="h-24 w-24 rounded-lg overflow-hidden border-2 border-slate-200 bg-slate-100">
                  <img src={logoUrl} alt="Company logo" className="h-full w-full object-contain" />
                </div>
                <button
                  type="button"
                  onClick={handleLogoDelete}
                  className="absolute -top-2 -right-2 p-1.5 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg"
                  title="Delete logo"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="h-24 w-24 rounded-lg bg-slate-200 flex items-center justify-center">
                <Building2 className="h-12 w-12 text-slate-400" />
              </div>
            )}
            <div className="mt-2">
              <label
                htmlFor="logo-upload"
                className={`
                  inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer
                  ${isUploadingLogo ? 'opacity-50 cursor-not-allowed' : ''}
                `}
              >
                <Upload className="h-4 w-4" />
                {isUploadingLogo ? 'Uploading...' : 'Upload Logo'}
              </label>
              <input
                id="logo-upload"
                type="file"
                className="hidden"
                accept="image/jpeg,image/jpg,image/png,image/webp"
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    void handleLogoUpload(e.target.files[0]);
                  }
                }}
                disabled={isUploadingLogo}
              />
            </div>
          </div>

          {/* Company Name */}
          <div>
            <label htmlFor="name" className="block text-sm font-medium text-slate-700 mb-1">
              Company Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              required
            />
          </div>

          {/* Address */}
          <div>
            <label htmlFor="address" className="block text-sm font-medium text-slate-700 mb-1">
              Address
            </label>
            <textarea
              id="address"
              value={formData.address}
              onChange={(e) => setFormData((prev) => ({ ...prev, address: e.target.value }))}
              rows={3}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* City, State, Pincode */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-slate-700 mb-1">
                City
              </label>
              <input
                type="text"
                id="city"
                value={formData.city}
                onChange={(e) => setFormData((prev) => ({ ...prev, city: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label htmlFor="state" className="block text-sm font-medium text-slate-700 mb-1">
                State
              </label>
              <input
                type="text"
                id="state"
                value={formData.state}
                onChange={(e) => setFormData((prev) => ({ ...prev, state: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
            <div>
              <label htmlFor="pincode" className="block text-sm font-medium text-slate-700 mb-1">
                Pincode
              </label>
              <input
                type="text"
                id="pincode"
                value={formData.pincode}
                onChange={(e) => setFormData((prev) => ({ ...prev, pincode: e.target.value }))}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
            </div>
          </div>

          {/* GSTIN */}
          <div>
            <label htmlFor="gstin" className="block text-sm font-medium text-slate-700 mb-1">
              GSTIN
            </label>
            <input
              type="text"
              id="gstin"
              value={formData.gstin}
              onChange={(e) => setFormData((prev) => ({ ...prev, gstin: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              placeholder="29ABCDE1234F1Z5"
            />
          </div>

          {/* Save Button */}
          <div className="flex items-center justify-end pt-4 border-t border-slate-200">
            <button
              type="submit"
              disabled={isSaving || !formData.name.trim()}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isSaving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};

export default OrganizationSettingsPage;

