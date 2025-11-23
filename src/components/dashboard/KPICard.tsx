import clsx from 'clsx';
import { ReactNode } from 'react';

interface KPICardProps {
  title: string;
  value: string;
  description?: string;
  icon?: ReactNode;
  variant?: 'default' | 'success' | 'warning';
}

const variantClasses: Record<NonNullable<KPICardProps['variant']>, string> = {
  default: 'bg-white border-slate-200',
  success: 'bg-emerald-50 border-emerald-100',
  warning: 'bg-amber-50 border-amber-100',
};

export const KPICard = ({ title, value, description, icon, variant = 'default' }: KPICardProps) => {
  return (
    <article
      className={clsx(
        'flex flex-col rounded-2xl border p-4 shadow-sm transition hover:shadow-md',
        variantClasses[variant]
      )}
      data-testid={`kpi-${title}`}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value}</p>
        </div>
        {icon && <div className="text-slate-400">{icon}</div>}
      </div>
      {description && <p className="mt-3 text-sm text-slate-500">{description}</p>}
    </article>
  );
};

export default KPICard;
