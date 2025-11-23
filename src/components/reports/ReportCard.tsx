import { type ReactNode } from 'react';
import { Download } from 'lucide-react';

interface ReportCardProps {
  title: string;
  description?: string;
  onExport?: () => void;
  children: ReactNode;
  id?: string;
}

export const ReportCard = ({ title, description, onExport, children, id }: ReportCardProps) => {
  return (
    <section id={id} className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
          {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
        </div>
        {onExport && (
          <button
            type="button"
            onClick={onExport}
            className="flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        )}
      </div>
      {children}
    </section>
  );
};

export default ReportCard;

