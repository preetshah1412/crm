const DashboardPage = () => {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Dashboard</h1>
        <p className="text-sm text-slate-500">
          Sales KPIs, pipeline insights, and latest activities will appear here.
        </p>
      </header>
      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
        No data (seed required). Hook up charts and stats once the data layer is ready.
      </div>
    </section>
  );
};

export default DashboardPage;
