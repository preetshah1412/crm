import { useState, useRef, useEffect } from 'react';
import { Upload, X, Link as LinkIcon, Play } from 'lucide-react';

import { supabase } from '@/api/supabaseClient';
import { toast } from '@/utils/toast';

interface CallRecorderStubProps {
  callId: string;
  currentRecordingPath?: string | null;
  onRecordingUploaded: (recordingPath: string) => void;
  onRecordingDeleted?: () => void;
}

const ALLOWED_TYPES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/webm', 'video/mp4', 'video/webm'];
const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export const CallRecorderStub = ({
  callId,
  currentRecordingPath,
  onRecordingUploaded,
  onRecordingDeleted,
}: CallRecorderStubProps) => {
  const [isUploading, setIsUploading] = useState(false);
  const [externalLink, setExternalLink] = useState('');
  const [showExternalLinkInput, setShowExternalLinkInput] = useState(false);
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Get signed URL for existing recording
  const loadSignedUrl = async (path: string) => {
    try {
      // Check if it's a storage path or external URL
      if (path.startsWith('http://') || path.startsWith('https://')) {
        setSignedUrl(path);
        return;
      }

      // Extract path from storage URL if it's a full URL
      const pathParts = path.split('/');
      const bucketIndex = pathParts.findIndex((part) => part === 'call-recordings');
      if (bucketIndex === -1) {
        // Assume it's already a storage path
        const { data, error } = await supabase.storage
          .from('call-recordings')
          .createSignedUrl(path, 3600);

        if (error) throw error;
        setSignedUrl(data.signedUrl);
      } else {
        const filePath = pathParts.slice(bucketIndex + 1).join('/');
        const { data, error } = await supabase.storage
          .from('call-recordings')
          .createSignedUrl(filePath, 3600);

        if (error) throw error;
        setSignedUrl(data.signedUrl);
      }
    } catch (err) {
      console.error('Failed to load signed URL:', err);
      toast.error({
        title: 'Failed to load recording',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  // Load signed URL when component mounts with existing recording
  useEffect(() => {
    if (currentRecordingPath) {
      void loadSignedUrl(currentRecordingPath);
    }
  }, [currentRecordingPath]);

  const handleFileUpload = async (file: File) => {
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error({
        title: 'Invalid file type',
        description: 'Please upload an audio or video file (MP3, WAV, MP4, WebM)',
      });
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      toast.error({
        title: 'File too large',
        description: 'File size must be less than 100MB',
      });
      return;
    }

    setIsUploading(true);
    try {
      const fileExt = file.name.split('.').pop();
      const filePath = `${callId}/${crypto.randomUUID()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('call-recordings')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false,
        });

      if (uploadError) {
        throw uploadError;
      }

      onRecordingUploaded(filePath);
      toast.success({
        title: 'Recording uploaded',
        description: 'Call recording has been saved.',
      });

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      toast.error({
        title: 'Upload failed',
        description: err instanceof Error ? err.message : 'Failed to upload recording',
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleExternalLink = () => {
    if (!externalLink.trim()) {
      toast.error({
        title: 'Invalid link',
        description: 'Please enter a valid URL',
      });
      return;
    }

    // Validate URL
    try {
      new URL(externalLink);
      onRecordingUploaded(externalLink);
      setExternalLink('');
      setShowExternalLinkInput(false);
      toast.success({
        title: 'Recording link saved',
        description: 'External recording link has been saved.',
      });
    } catch {
      toast.error({
        title: 'Invalid URL',
        description: 'Please enter a valid URL (e.g., https://example.com/recording.mp3)',
      });
    }
  };

  const handleDeleteRecording = async () => {
    if (!currentRecordingPath) return;

    if (!confirm('Are you sure you want to delete this recording?')) {
      return;
    }

    try {
      // Check if it's a storage path
      if (!currentRecordingPath.startsWith('http://') && !currentRecordingPath.startsWith('https://')) {
        const pathParts = currentRecordingPath.split('/');
        const bucketIndex = pathParts.findIndex((part) => part === 'call-recordings');
        const filePath = bucketIndex !== -1
          ? pathParts.slice(bucketIndex + 1).join('/')
          : currentRecordingPath;

        const { error } = await supabase.storage.from('call-recordings').remove([filePath]);
        if (error) throw error;
      }

      if (onRecordingDeleted) {
        onRecordingDeleted();
      }
      setSignedUrl(null);
      toast.success({
        title: 'Recording deleted',
        description: 'Call recording has been removed.',
      });
    } catch (err) {
      toast.error({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Failed to delete recording',
      });
    }
  };

  return (
    <div className="space-y-4">
      {currentRecordingPath && signedUrl ? (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Play className="h-5 w-5 text-brand-600" />
              <div>
                <p className="text-sm font-medium text-slate-900">Recording Available</p>
                <a
                  href={signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-brand-600 hover:text-brand-700"
                >
                  Play Recording
                </a>
              </div>
            </div>
            {onRecordingDeleted && (
              <button
                type="button"
                onClick={handleDeleteRecording}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete recording"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="rounded-lg border-2 border-dashed border-slate-300 p-4">
            <label
              htmlFor={`recording-upload-${callId}`}
              className={`
                flex flex-col items-center justify-center cursor-pointer
                transition-colors
                ${isUploading ? 'opacity-50 cursor-not-allowed' : 'hover:bg-slate-50'}
              `}
            >
              <input
                id={`recording-upload-${callId}`}
                type="file"
                className="hidden"
                ref={fileInputRef}
                onChange={(e) => {
                  if (e.target.files?.[0]) {
                    void handleFileUpload(e.target.files[0]);
                  }
                }}
                accept={ALLOWED_TYPES.join(',')}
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
                    <span className="font-semibold">Click to upload</span> recording
                  </p>
                  <p className="text-xs text-slate-500">MP3, WAV, MP4, WebM (MAX. 100MB)</p>
                </>
              )}
            </label>
          </div>

          {!showExternalLinkInput ? (
            <button
              type="button"
              onClick={() => setShowExternalLinkInput(true)}
              className="flex items-center gap-2 text-sm text-brand-600 hover:text-brand-700"
            >
              <LinkIcon className="h-4 w-4" />
              Or add external link
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <input
                type="url"
                value={externalLink}
                onChange={(e) => setExternalLink(e.target.value)}
                placeholder="https://example.com/recording.mp3"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              />
              <button
                type="button"
                onClick={handleExternalLink}
                className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowExternalLinkInput(false);
                  setExternalLink('');
                }}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CallRecorderStub;

