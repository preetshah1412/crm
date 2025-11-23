import clsx from 'clsx';

interface ToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
}

export const Toggle = ({ checked, onChange, label, disabled }: ToggleProps) => {
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <div className="relative">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          disabled={disabled}
          className="sr-only"
        />
        <div
          className={clsx(
            'block w-11 h-6 rounded-full transition-colors',
            checked ? 'bg-brand-600' : 'bg-slate-300',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        />
        <div
          className={clsx(
            'absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform',
            checked ? 'transform translate-x-5' : 'transform translate-x-0'
          )}
        />
      </div>
      {label && (
        <span className={clsx('text-sm text-slate-700', disabled && 'opacity-50')}>{label}</span>
      )}
    </label>
  );
};

export default Toggle;

