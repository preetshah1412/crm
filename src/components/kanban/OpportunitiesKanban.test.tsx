import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Opportunity, OpportunityStage } from '@/types/opportunity';
import OpportunitiesKanban from './OpportunitiesKanban';

const {
  mockUseOpportunities,
  mockToast,
  realtimeListeners,
  channel,
  dndMock,
  OPPORTUNITY_QUERY_KEY,
} = vi.hoisted(() => {
  const realtimeListeners: ((payload: any) => void)[] = [];
  const channel = {
    on: vi.fn((_event: unknown, _filter: unknown, callback: (payload: any) => void) => {
      realtimeListeners.push(callback);
      return channel;
    }),
    subscribe: vi.fn(() => ({ data: { subscription: {} } })),
  };

  return {
    realtimeListeners,
    channel,
    mockUseOpportunities: vi.fn(),
    mockToast: {
      success: vi.fn(),
      error: vi.fn(),
      info: vi.fn(),
      subscribe: vi.fn().mockReturnValue(() => {}),
      push: vi.fn(),
    },
    dndMock: {
      lastOnDragEnd: undefined as ((result: any) => void) | undefined,
    },
    OPPORTUNITY_QUERY_KEY: ['opportunities'] as const,
  };
});

vi.mock('@/hooks/useOpportunities', () => ({
  useOpportunities: (...args: unknown[]) => mockUseOpportunities(...args),
  OPPORTUNITIES_QUERY_KEY: OPPORTUNITY_QUERY_KEY,
}));

vi.mock('@/utils/toast', () => ({
  toast: mockToast,
}));

vi.mock('@/api/supabaseClient', () => ({
  supabase: {
    channel: vi.fn(() => channel),
    removeChannel: vi.fn(),
  },
}));

vi.mock('@hello-pangea/dnd', () => ({
  DragDropContext: ({ children, onDragEnd }: any) => {
    dndMock.lastOnDragEnd = onDragEnd;
    return <div data-testid="drag-context">{children}</div>;
  },
  Droppable: ({ droppableId, children }: any) => (
    <div data-testid={`droppable-${droppableId}`}>
      {children(
        {
          innerRef: () => null,
          droppableProps: { 'data-droppable-id': droppableId },
        },
        { isDraggingOver: false }
      )}
    </div>
  ),
  Draggable: ({ draggableId, children }: any) => (
    <div data-testid={`draggable-${draggableId}`}>
      {children(
        {
          innerRef: () => null,
          draggableProps: {},
          dragHandleProps: {},
        },
        { isDragging: false }
      )}
    </div>
  ),
}));

const sampleOpportunity = (stage: OpportunityStage, overrides?: Partial<Opportunity>): Opportunity => ({
  id: overrides?.id ?? `opp-${stage}`,
  title: overrides?.title ?? 'Luxury Resort Tiles',
  stage,
  expected_close_date: overrides?.expected_close_date ?? '2025-12-01',
  total_amount: overrides?.total_amount ?? 850000,
  assigned_to: null,
  created_by: null,
  updated_at: null,
  lead: {
    id: 'lead-1',
    contact: {
      id: 'contact-1',
      name: overrides?.lead?.contact?.name ?? 'Everstone Architects',
      company: 'Everstone',
      email: 'design@everstone.com',
      phone: '+91 99999 88888',
      city: 'Mumbai',
    },
  },
  items: [
    {
      id: 'item-1',
      qty: 100,
      unit_price: 8500,
      product: {
        id: 'prod-1',
        sku: 'TILE-PLATINUM',
        name: 'Platinum Gray 24x24',
      },
    },
  ],
  ...overrides,
});

const renderKanban = (
  {
    opportunities,
    mutateAsync,
    isLoading = false,
    error = null,
  }: {
    opportunities: Opportunity[];
    mutateAsync?: ReturnType<typeof vi.fn>;
    isLoading?: boolean;
    error?: { message: string } | null;
  }
) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  queryClient.setQueryData(OPPORTUNITY_QUERY_KEY, opportunities);

  const updateStage = {
    mutateAsync: mutateAsync ?? vi.fn().mockResolvedValue(undefined),
  };

  mockUseOpportunities.mockReturnValue({
    opportunities,
    isLoading,
    error,
    refetch: vi.fn(),
    updateStage,
  });

  render(
    <QueryClientProvider client={queryClient}>
      <OpportunitiesKanban />
    </QueryClientProvider>
  );

  return { queryClient, updateStage };
};

beforeEach(() => {
  vi.clearAllMocks();
  realtimeListeners.length = 0;
  channel.on.mockClear();
  channel.subscribe.mockClear();
});

describe('OpportunitiesKanban', () => {
  it('renders lanes and opportunity cards', () => {
    renderKanban({ opportunities: [sampleOpportunity('New')] });

    expect(screen.getByText('New')).toBeInTheDocument();
    expect(screen.getByText('Lost')).toBeInTheDocument();
    expect(screen.getByText('Luxury Resort Tiles')).toBeInTheDocument();
    expect(screen.getByText('Everstone Architects')).toBeInTheDocument();
  });

  it('invokes updateStage on drag-and-drop', async () => {
    const mutateAsync = vi.fn().mockResolvedValue(undefined);
    renderKanban({ opportunities: [sampleOpportunity('New', { id: 'opp-1' })], mutateAsync });

    dndMock.lastOnDragEnd?.({
      draggableId: 'opp-1',
      source: { droppableId: 'New', index: 0 },
      destination: { droppableId: 'Won', index: 0 },
      type: 'DEFAULT',
      reason: 'DROP',
      mode: 'FLUID',
      combine: null,
    });

    await waitFor(() => {
      expect(mutateAsync).toHaveBeenCalledWith({ id: 'opp-1', stage: 'Won' });
      expect(mockToast.success).toHaveBeenCalledWith({
        title: 'Stage updated',
        description: 'Moved to Won',
      });
    });
  });

  it('rolls back optimistically when mutation fails', async () => {
    const mutateAsync = vi.fn().mockRejectedValue(new Error('Network failed'));
    const { queryClient } = renderKanban({
      opportunities: [sampleOpportunity('New', { id: 'opp-2' })],
      mutateAsync,
    });

    dndMock.lastOnDragEnd?.({
      draggableId: 'opp-2',
      source: { droppableId: 'New', index: 0 },
      destination: { droppableId: 'Won', index: 0 },
      type: 'DEFAULT',
      reason: 'DROP',
      mode: 'FLUID',
      combine: null,
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalled();
    });

    const cached = queryClient.getQueryData<Opportunity[]>(OPPORTUNITY_QUERY_KEY);
    expect(cached?.[0].stage).toBe('New');
  });

  it('applies realtime updates to the query cache', async () => {
    const { queryClient } = renderKanban({
      opportunities: [sampleOpportunity('New', { id: 'opp-3' })],
    });

    realtimeListeners.forEach((callback) =>
      callback({
        eventType: 'UPDATE',
        new: { id: 'opp-3', stage: 'Negotiation', updated_at: '2025-01-01T00:00:00Z' },
      })
    );

    await waitFor(() => {
      const cached = queryClient.getQueryData<Opportunity[]>(OPPORTUNITY_QUERY_KEY);
      expect(cached?.[0].stage).toBe('Negotiation');
    });
  });
});
