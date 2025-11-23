import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  DragDropContext,
  Droppable,
  Draggable,
  type DropResult,
} from '@hello-pangea/dnd';
import { format } from 'date-fns';
import { useQueryClient } from '@tanstack/react-query';
import { MoreHorizontal } from 'lucide-react';
import clsx from 'clsx';
import type { RealtimePostgresChangesPayload } from '@supabase/supabase-js';

import { useOpportunities, OPPORTUNITIES_QUERY_KEY } from '@/hooks/useOpportunities';
import type { Opportunity, OpportunityStage } from '@/types/opportunity';
import { OPPORTUNITY_STAGES } from '@/types/opportunity';
import { toast } from '@/utils/toast';
import { supabase } from '@/api/supabaseClient';
import ConvertOpportunityButton from '@/components/orders/ConvertOpportunityButton';

const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const cloneOpportunities = (data: Opportunity[] | undefined): Opportunity[] =>
  (data ?? []).map((opp) => ({
    ...opp,
    lead: opp.lead
      ? {
          ...opp.lead,
          contact: opp.lead.contact ? { ...opp.lead.contact } : null,
        }
      : null,
    items: opp.items.map((item) => ({
      ...item,
      product: item.product ? { ...item.product } : null,
    })),
  }));

const OpportunityCard = ({ opportunity }: { opportunity: Opportunity }) => {
  const [menuOpen, setMenuOpen] = useState(false);

  const productSummary = useMemo(() => {
    const labeled = opportunity.items
      .map((item) => item.product?.sku ?? item.product?.name)
      .filter((label): label is string => Boolean(label));
    if (labeled.length === 0) {
      return 'No tiles linked yet';
    }
    const visible = labeled.slice(0, 2).join(', ');
    const remaining = labeled.length > 2 ? ` +${labeled.length - 2} more` : '';
    return visible + remaining;
  }, [opportunity.items]);

  const expectedDate = opportunity.expected_close_date
    ? format(new Date(opportunity.expected_close_date), 'MMM d, yyyy')
    : 'Date TBD';

  const contactName = opportunity.lead?.contact?.name ?? 'Unassigned lead';

  const closeMenu = () => setMenuOpen(false);

  return (
    <article
      className="group relative rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
      data-testid={`kanban-card-${opportunity.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-slate-500">{contactName}</p>
          <h3 className="text-lg font-semibold text-slate-900">{opportunity.title}</h3>
        </div>
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <MoreHorizontal className="h-5 w-5" />
          </button>
          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 z-10 mt-2 w-48 rounded-lg border border-slate-200 bg-white py-2 text-sm shadow-lg"
            >
              <button
                type="button"
                className="block w-full px-4 py-2 text-left text-slate-600 hover:bg-slate-50"
                onClick={() => {
                  toast.info({ title: 'View coming soon', description: opportunity.title });
                  closeMenu();
                }}
              >
                View
              </button>
              <button
                type="button"
                className="block w-full px-4 py-2 text-left text-slate-600 hover:bg-slate-50"
                onClick={() => {
                  toast.info({ title: 'Edit coming soon', description: opportunity.title });
                  closeMenu();
                }}
              >
                Edit
              </button>
              <div onClick={closeMenu}>
                <ConvertOpportunityButton opportunity={opportunity} />
              </div>
            </div>
          )}
        </div>
      </div>
      <dl className="mt-4 space-y-3 text-sm text-slate-600">
        <div className="flex items-center justify-between">
          <dt className="font-medium text-slate-500">Value</dt>
          <dd className="text-base font-semibold text-slate-900">
            {currencyFormatter.format(opportunity.total_amount)}
          </dd>
        </div>
        <div className="flex items-center justify-between">
          <dt className="font-medium text-slate-500">Close date</dt>
          <dd>{expectedDate}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">Tiles</dt>
          <dd>{productSummary}</dd>
        </div>
      </dl>
    </article>
  );
};

const useRealtimeOpportunities = () => {
  const queryClient = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('opportunities-kanban')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'opportunities' },
        (payload: RealtimePostgresChangesPayload<Record<string, unknown>>) => {
          if (payload.eventType === 'UPDATE' && payload.new) {
            queryClient.setQueryData<Opportunity[]>(OPPORTUNITIES_QUERY_KEY, (current) => {
              if (!current) return current;
              const nextStage = (payload.new.stage as OpportunityStage | undefined) ?? null;
              if (!nextStage) return current;
              return current.map((opp) =>
                opp.id === payload.new.id
                  ? {
                      ...opp,
                      stage: nextStage,
                      updated_at: (payload.new.updated_at as string | null) ?? opp.updated_at,
                    }
                  : opp
              );
            });
            return;
          }

          if (payload.eventType === 'DELETE' && payload.old) {
            queryClient.setQueryData<Opportunity[]>(OPPORTUNITIES_QUERY_KEY, (current) =>
              current?.filter((opp) => opp.id !== payload.old?.id)
            );
            return;
          }

          if (payload.eventType === 'INSERT') {
            queryClient.invalidateQueries({ queryKey: OPPORTUNITIES_QUERY_KEY });
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [queryClient]);
};

const OpportunitiesKanban = () => {
  const { opportunities, isLoading, error, refetch, updateStage } = useOpportunities();
  const queryClient = useQueryClient();

  useRealtimeOpportunities();

  const grouped = useMemo(() => {
    const lanes = OPPORTUNITY_STAGES.reduce(
      (acc, stage) => {
        acc[stage] = [];
        return acc;
      },
      {} as Record<OpportunityStage, Opportunity[]>
    );

    opportunities.forEach((opp) => {
      lanes[opp.stage]?.push(opp);
    });

    OPPORTUNITY_STAGES.forEach((stage) => {
      lanes[stage] = lanes[stage].sort((a, b) => {
        const aDate = a.expected_close_date ? new Date(a.expected_close_date).getTime() : Infinity;
        const bDate = b.expected_close_date ? new Date(b.expected_close_date).getTime() : Infinity;
        return aDate - bDate;
      });
    });

    return lanes;
  }, [opportunities]);

  const applyStageChange = useCallback(
    async (opportunityId: string, nextStage: OpportunityStage, options?: { silent?: boolean }) => {
      const snapshot = cloneOpportunities(
        queryClient.getQueryData<Opportunity[]>(OPPORTUNITIES_QUERY_KEY)
      );

      queryClient.setQueryData<Opportunity[]>(OPPORTUNITIES_QUERY_KEY, (current = []) =>
        current.map((opp) => (opp.id === opportunityId ? { ...opp, stage: nextStage } : opp))
      );

      try {
        await updateStage.mutateAsync({ id: opportunityId, stage: nextStage });
        if (!options?.silent) {
          toast.success({
            title: 'Stage updated',
            description: `Moved to ${nextStage}`,
          });
        }
      } catch (mutationError) {
        queryClient.setQueryData(OPPORTUNITIES_QUERY_KEY, snapshot);
        const message =
          mutationError instanceof Error ? mutationError.message : 'Something went wrong';
        toast.error({
          title: 'Failed to move card',
          description: message,
          action: {
            label: 'Retry',
            onClick: () => {
              void applyStageChange(opportunityId, nextStage, { silent: true });
            },
          },
        });
      }
    },
    [queryClient, updateStage]
  );

  const handleDragEnd = useCallback(
    (result: DropResult) => {
      const { destination, source, draggableId } = result;
      if (!destination || destination.droppableId === source.droppableId) {
        return;
      }

      const nextStage = destination.droppableId as OpportunityStage;
      void applyStageChange(draggableId, nextStage);
    },
    [applyStageChange]
  );

  if (isLoading) {
    return (
      <div className="flex gap-4 overflow-x-auto pb-4">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="w-72 flex-shrink-0 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
            <div className="mt-4 space-y-2">
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
              <div className="h-24 animate-pulse rounded-xl bg-slate-100" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        <p>Unable to load opportunities: {error.message}</p>
        <button
          type="button"
          onClick={() => void refetch()}
          className="mt-3 rounded-lg border border-red-200 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-red-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <section aria-label="Opportunity pipeline" className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">Pipeline overview</h2>
          <p className="text-sm text-slate-500">Drag cards between stages to keep revenue forecasts accurate.</p>
        </div>
      </div>
      <DragDropContext onDragEnd={handleDragEnd}>
        <div className="flex gap-4 overflow-x-auto pb-4">
          {OPPORTUNITY_STAGES.map((stage) => (
            <Droppable key={stage} droppableId={stage}>
              {(provided, snapshot) => (
                <div
                  ref={provided.innerRef}
                  {...provided.droppableProps}
                  data-testid={`lane-${stage}`}
                  className={clsx(
                    'flex w-80 flex-shrink-0 flex-col rounded-2xl border border-slate-200 bg-slate-50 p-4',
                    snapshot.isDraggingOver && 'border-brand-200 bg-brand-50'
                  )}
                >
                  <header className="mb-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{stage}</p>
                      <p className="text-2xl font-bold text-slate-900">{grouped[stage].length}</p>
                    </div>
                    <span className="rounded-full bg-white px-2 py-1 text-xs font-medium text-slate-500">
                      {grouped[stage].length === 1 ? 'card' : 'cards'}
                    </span>
                  </header>
                  <div className="flex flex-1 flex-col gap-3">
                    {grouped[stage].length === 0 && (
                      <p className="rounded-xl border border-dashed border-slate-200 bg-white p-3 text-center text-xs text-slate-400">
                        No deals in this stage
                      </p>
                    )}
                    {grouped[stage].map((opportunity, index) => (
                      <Draggable key={opportunity.id} draggableId={opportunity.id} index={index}>
                        {(dragProvided, dragSnapshot) => (
                          <div
                            ref={dragProvided.innerRef}
                            {...dragProvided.draggableProps}
                            {...dragProvided.dragHandleProps}
                            className={clsx(
                              dragSnapshot.isDragging && 'rotate-1 shadow-xl',
                              'cursor-grab'
                            )}
                          >
                            <OpportunityCard opportunity={opportunity} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                </div>
              )}
            </Droppable>
          ))}
        </div>
      </DragDropContext>
    </section>
  );
};

export default OpportunitiesKanban;
