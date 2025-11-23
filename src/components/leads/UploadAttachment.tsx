import { useState, useRef } from 'react';
import { Upload, X } from 'lucide-react';

import { toast } from '@/utils/toast';

interface UploadAttachmentProps {
  leadId: string;
  onUploadComplete?: () => void;
  onUpload: (file: File) => Promise<void>;
}

export const UploadAttachment = ({ leadId, onUploadComplete, onUpload }: UploadAttachmentProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    if (!file) return;

    // Validate file size (max 10MB)
    const maxSize = 10 * 1024 * 1024; // 10MB
    if (file.size > maxSize) {
      toast.error({
        title: 'File too large',
        description: 'File size must be less than 10MB',
      });
      return;
    }

    setIsUploading(true);
    try {
      await onUpload(file);
      toast.success({
        title: 'File uploaded',
        description: `${file.name} has been uploaded successfully.`,
      });
      if (onUploadComplete) {
        onUploadComplete();
      }
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      toast.error({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Failed to upload file',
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
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <label
        htmlFor={`file-upload-${leadId}`}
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
          ref={fileInputRef}
          id={`file-upload-${leadId}`}
          type="file"
          className="hidden"
          onChange={handleChange}
          disabled={isUploading}
        />
        <div className="flex flex-col items-center justify-center pt-5 pb-6">
          {isUploading ? (
            <>
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-600 mb-2"></div>
              <p className="mb-2 text-sm text-slate-500">Uploading...</p>
            </>
          ) : (
            <>
              <Upload className="w-8 h-8 mb-2 text-slate-400" />
              <p className="mb-2 text-sm text-slate-500">
                <span className="font-semibold">Click to upload</span> or drag and drop
              </p>
              <p className="text-xs text-slate-500">Max file size: 10MB</p>
            </>
          )}
        </div>
      </label>
    </div>
  );
};

export default UploadAttachment;
