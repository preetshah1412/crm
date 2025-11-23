import { supabase } from '@/api/supabaseClient';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE = 2 * 1024 * 1024; // 2MB

export const validateAvatarFile = (file: File): { valid: boolean; error?: string } => {
  if (!ALLOWED_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Please upload a valid image file (JPEG, PNG, or WebP)',
    };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: 'File size must be less than 2MB',
    };
  }

  return { valid: true };
};

export const uploadAvatar = async (userId: string, file: File): Promise<string> => {
  const validation = validateAvatarFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const fileExt = file.name.split('.').pop();
  const filePath = `${userId}/${crypto.randomUUID()}.${fileExt}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) {
    throw uploadError;
  }

  const { data: publicUrlData } = supabase.storage.from('avatars').getPublicUrl(filePath);
  return publicUrlData.publicUrl;
};

export const deleteAvatar = async (avatarUrl: string): Promise<void> => {
  // Extract path from URL
  const urlParts = avatarUrl.split('/');
  const bucketIndex = urlParts.findIndex((part) => part === 'avatars');
  if (bucketIndex === -1) {
    throw new Error('Invalid avatar URL');
  }
  const filePath = urlParts.slice(bucketIndex + 1).join('/');

  const { error } = await supabase.storage.from('avatars').remove([filePath]);

  if (error) {
    throw error;
  }
};

