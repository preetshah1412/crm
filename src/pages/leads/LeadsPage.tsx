import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';

import { useLeads } from '@/hooks/useLeads';
import type { LeadFilters, LeadStatus } from '@/types/lead';
import LeadListItem from '@/components/leads/LeadListItem';
import LeadForm, { type LeadFormData } from '@/components/leads/LeadForm';
import { toast } from '@/utils/toast';

const LEAD_STATUSES: LeadStatus[] = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];

const LeadsPage = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<LeadFilters>({});
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);

  // Combine search with filters
  const queryFilters: LeadFilters = {
    ...filters,
    ...(search.trim() ? { search: search.trim() } : {}),
  };

  const { leads, isLoading, error, createLead } = useLeads(queryFilters);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearch(e.target.value);
  };

  const handleFilterChange = (key: keyof LeadFilters, value: string | undefined) => {
    setFilters((prev) => {
      const updated = { ...prev };
      if (value === '' || value === undefined) {
        delete updated[key];
      } else {
        updated[key] = value;
      }
      return updated;
    });
  };

  const handleCreateLead = async (data: LeadFormData) => {
    try {
      const newLead = await createLead.mutateAsync({
        name: data.name,
        email: data.email,
        phone: data.phone,
        city: data.city,
        company: data.company,
        status: data.status,
        source: data.source,
        type: data.type,
        notes: data.notes,
      });
      toast.success({ title: 'Lead created', description: `${data.name} has been added.` });
      setShowForm(false);
      // Navigate to the new lead detail page
      navigate(`/leads/${newLead.id}`);
    } catch (err) {
      toast.error({
        title: 'Failed to create lead',
        description: err instanceof Error ? err.message : 'An error occurred',
      });
    }
  };

  // Get unique cities and companies from leads for filter options
  const uniqueCities = Array.from(new Set(leads.map((lead) => lead.contact?.city).filter(Boolean) as string[])).sort();
  const uniqueCompanies = Array.from(new Set(leads.map((lead) => lead.contact?.company).filter(Boolean) as string[])).sort();

  return (
    <section className="space-y-6">
      <header className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Leads</h1>
          <p className="text-sm text-slate-500">
            Track customer and architect leads with filters and assignments.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 transition-colors"
        >
          <Plus className="h-4 w-4" />
          New Lead
        </button>
      </header>

      {/* Search and Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="space-y-4">
          {/* Search Bar */}
          <div>
            <label htmlFor="search" className="block text-sm font-medium text-slate-700 mb-1">
              Search
            </label>
            <input
              type="text"
              id="search"
              placeholder="Search by name, email, or phone..."
              value={search}
              onChange={handleSearchChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
            />
          </div>

          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="status-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                id="status-filter"
                value={filters.status ?? ''}
                onChange={(e) => handleFilterChange('status', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Statuses</option>
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="city-filter" className="block text-sm font-medium text-slate-700 mb-1">
                City
              </label>
              <select
                id="city-filter"
                value={filters.city ?? ''}
                onChange={(e) => handleFilterChange('city', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Cities</option>
                {uniqueCities.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="company-filter" className="block text-sm font-medium text-slate-700 mb-1">
                Company
              </label>
              <select
                id="company-filter"
                value={filters.company ?? ''}
                onChange={(e) => handleFilterChange('company', e.target.value || undefined)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
              >
                <option value="">All Companies</option>
                {uniqueCompanies.map((company) => (
                  <option key={company} value={company}>
                    {company}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Lead Form Modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <LeadForm onSubmit={handleCreateLead} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      {/* Leads List */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        {isLoading && (
          <div className="py-12 text-center text-sm text-slate-500">Loading leads...</div>
        )}

        {error && (
          <div className="py-12 text-center">
            <p className="text-sm font-medium text-red-600">Error loading leads</p>
            <p className="mt-1 text-xs text-slate-500">{error.message}</p>
          </div>
        )}

        {!isLoading && !error && leads.length === 0 && (
          <div className="py-12 text-center">
            <p className="text-sm text-slate-500">No leads found.</p>
            {Object.keys(filters).length > 0 || search.trim() ? (
              <button
                type="button"
                onClick={() => {
                  setFilters({});
                  setSearch('');
                }}
                className="mt-2 text-sm text-brand-600 hover:text-brand-700"
              >
                Clear filters
              </button>
            ) : null}
          </div>
        )}

        {!isLoading && !error && leads.length > 0 && (
          <div className="space-y-3">
            {leads.map((lead) => (
              <LeadListItem key={lead.id} lead={lead} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default LeadsPage;
