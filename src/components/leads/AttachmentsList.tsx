import { Download, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

import type { LeadAttachment } from '@/types/lead';
import { supabase } from '@/api/supabaseClient';
import { toast } from '@/utils/toast';

interface AttachmentsListProps {
  attachments: LeadAttachment[];
  leadId: string;
  onDelete: (attachmentId: string, filePath: string) => Promise<void>;
}

const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

const getDownloadUrl = async (filePath: string): Promise<string> => {
  const { data } = await supabase.storage.from('lead-attachments').createSignedUrl(filePath, 3600);
  if (!data?.signedUrl) {
    throw new Error('Failed to generate download URL');
  }
  return data.signedUrl;
};

export const AttachmentsList = ({ attachments, leadId, onDelete }: AttachmentsListProps) => {
  const handleDownload = async (attachment: LeadAttachment) => {
    try {
      const url = await getDownloadUrl(attachment.file_path);
      const link = document.createElement('a');
      link.href = url;
      link.download = attachment.file_name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      toast.error({
        title: 'Download failed',
        description: err instanceof Error ? err.message : 'Failed to download file',
      });
    }
  };

  const handleDelete = async (attachment: LeadAttachment) => {
    if (!confirm(`Are you sure you want to delete "${attachment.file_name}"?`)) {
      return;
    }

    try {
      await onDelete(attachment.id, attachment.file_path);
      toast.success({
        title: 'File deleted',
        description: `${attachment.file_name} has been deleted.`,
      });
    } catch (err) {
      toast.error({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Failed to delete file',
      });
    }
  };

  if (attachments.length === 0) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-500 text-center py-4">No attachments yet</p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900 mb-4">Attachments</h3>
      <ul className="space-y-2">
        {attachments.map((attachment) => (
          <li
            key={attachment.id}
            className="flex items-center justify-between p-3 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-900 truncate">{attachment.file_name}</p>
              <p className="text-xs text-slate-500">
                {format(new Date(attachment.created_at), 'MMM d, yyyy h:mm a')}
              </p>
            </div>
            <div className="flex items-center gap-2 ml-4">
              <button
                type="button"
                onClick={() => handleDownload(attachment)}
                className="p-2 text-slate-600 hover:text-brand-600 hover:bg-slate-100 rounded-lg transition-colors"
                title="Download"
              >
                <Download className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => handleDelete(attachment)}
                className="p-2 text-slate-600 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                title="Delete"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default AttachmentsList;
