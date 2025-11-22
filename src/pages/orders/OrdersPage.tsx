const OrdersPage = () => {
  return (
    <section className="space-y-4">
      <header>
        <h1 className="text-2xl font-semibold text-slate-900">Orders</h1>
        <p className="text-sm text-slate-500">
          Convert opportunities to purchase orders and track fulfillment status.
        </p>
      </header>
      <div className="rounded-xl border border-dashed border-slate-300 p-6 text-sm text-slate-500">
        CSV exports, order detail views, and Supabase mutations will be implemented here.
      </div>
    </section>
  );
};

export default OrdersPage;
