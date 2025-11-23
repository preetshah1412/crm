import { useState, useRef } from 'react';
import { Upload, X, User } from 'lucide-react';

import { uploadAvatar, deleteAvatar, validateAvatarFile } from '@/utils/avatar';
import { toast } from '@/utils/toast';

interface AvatarUploaderProps {
  userId: string;
  currentAvatarUrl?: string | null;
  onAvatarUploaded: (avatarUrl: string) => void;
  onAvatarDeleted?: () => void;
}

export const AvatarUploader = ({
  userId,
  currentAvatarUrl,
  onAvatarUploaded,
  onAvatarDeleted,
}: AvatarUploaderProps) => {
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentAvatarUrl ?? null);
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;

    const validation = validateAvatarFile(file);
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid file');
      return;
    }

    setIsUploading(true);
    setError(null);

    try {
      // Delete old avatar if exists
      if (previewUrl && previewUrl !== currentAvatarUrl) {
        try {
          await deleteAvatar(previewUrl);
        } catch (err) {
          console.warn('Failed to delete old avatar:', err);
        }
      }

      const avatarUrl = await uploadAvatar(userId, file);
      setPreviewUrl(avatarUrl);
      onAvatarUploaded(avatarUrl);
      toast.success({
        title: 'Avatar uploaded',
        description: 'Your profile picture has been updated.',
      });

      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload avatar');
      toast.error({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Failed to upload avatar',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      void handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      void handleFile(e.target.files[0]);
    }
  };

  const handleDelete = async () => {
    if (!currentAvatarUrl) return;

    if (!confirm('Are you sure you want to delete your avatar?')) {
      return;
    }

    try {
      await deleteAvatar(currentAvatarUrl);
      setPreviewUrl(null);
      if (onAvatarDeleted) {
        onAvatarDeleted();
      }
      toast.success({
        title: 'Avatar deleted',
        description: 'Your profile picture has been removed.',
      });
    } catch (err) {
      toast.error({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Failed to delete avatar',
      });
    }
  };

  return (
    <div className="space-y-4">
      {previewUrl ? (
        <div className="relative inline-block">
          <div className="h-24 w-24 rounded-full overflow-hidden border-2 border-slate-200 bg-slate-100">
            <img src={previewUrl} alt="Avatar" className="h-full w-full object-cover" />
          </div>
          {onAvatarDeleted && (
            <button
              type="button"
              onClick={handleDelete}
              className="absolute -top-2 -right-2 p-1.5 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors shadow-lg"
              title="Delete avatar"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="h-24 w-24 rounded-full bg-slate-200 flex items-center justify-center">
          <User className="h-12 w-12 text-slate-400" />
        </div>
      )}

      <div>
        <label
          htmlFor="avatar-upload"
          className={`
            flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer
            transition-colors
            ${dragActive ? 'border-brand-500 bg-brand-50' : 'border-slate-300 hover:border-slate-400 hover:bg-slate-50'}
            ${isUploading ? 'opacity-50 cursor-not-allowed' : ''}
          `}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            id="avatar-upload"
            type="file"
            className="hidden"
            onChange={handleChange}
            ref={fileInputRef}
            accept="image/jpeg,image/jpg,image/png,image/webp"
            disabled={isUploading}
          />
          {isUploading ? (
            <>
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600 mb-2"></div>
              <p className="text-sm text-slate-500">Uploading...</p>
            </>
          ) : (
            <>
              <Upload className="h-8 w-8 mb-2 text-slate-400" />
              <p className="text-sm text-slate-500">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-slate-500">PNG, JPG, WEBP (MAX. 2MB)</p>
            </>
          )}
        </label>
        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}
      </div>
    </div>
  );
};

export default AvatarUploader;

