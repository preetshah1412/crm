import { Shield, CheckCircle } from 'lucide-react';

export const TwoFactorStub = () => {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-6">
      <div className="flex items-start gap-4">
        <div className="rounded-full bg-brand-100 p-3">
          <Shield className="h-6 w-6 text-brand-600" />
        </div>
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Two-Factor Authentication</h3>
          <p className="text-sm text-slate-600 mb-4">
            Add an extra layer of security to your account by enabling two-factor authentication. This
            feature will be available in a future update.
          </p>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <CheckCircle className="h-4 w-4" />
            <span>Coming soon</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TwoFactorStub;

