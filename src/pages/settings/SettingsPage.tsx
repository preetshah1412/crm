const SettingsPage = () => {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Settings</h1>
        <p className="text-sm text-slate-500">Admin-only configuration for users, products, and integrations.</p>
      </header>
      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
        Restricted area. Only admins can access this page.
      </div>
    </section>
  );
};

export default SettingsPage;
