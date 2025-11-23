import PasswordChangeForm from '@/components/settings/PasswordChangeForm';
import TwoFactorStub from '@/components/settings/TwoFactorStub';

const AccountSecurityPage = () => {
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Account Security</h1>
        <p className="text-sm text-slate-500">Manage your password and security settings.</p>
      </header>

      {/* Change Password */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900 mb-4">Change Password</h2>
        <PasswordChangeForm />
      </div>

      {/* Two-Factor Authentication */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <TwoFactorStub />
      </div>
    </section>
  );
};

export default AccountSecurityPage;

