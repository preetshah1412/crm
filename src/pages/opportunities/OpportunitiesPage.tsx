import OpportunitiesKanban from '@/components/kanban/OpportunitiesKanban';

const OpportunitiesPage = () => {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Opportunities</h1>
        <p className="text-sm text-slate-500">
          Drag opportunities across the pipeline to keep revenue forecasts accurate.
        </p>
      </header>
      <OpportunitiesKanban />
    </section>
  );
};

export default OpportunitiesPage;
