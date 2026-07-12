import { render, screen, fireEvent } from '@testing-library/react';
import BoardFilters from '../components/board/BoardFilters';
import { useBoardStore } from '../stores/boardStore';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { vi } from 'vitest';

vi.mock('../stores/boardStore');
vi.mock('../stores/workspaceStore');

describe('BoardFilters', () => {
  const mockSetFilter = vi.fn();
  const mockClearFilters = vi.fn();

  beforeEach(() => {
    vi.mocked(useBoardStore).mockReturnValue({
      filters: {
        searchQuery: '',
        assigneeId: null,
        priority: null,
        labelId: null,
        dueDateRange: null,
      },
      setFilter: mockSetFilter,
      clearFilters: mockClearFilters,
      columns: [
        {
          id: 'c1',
          tasks: [
            {
              id: 't1',
              labels: [{ label: { id: 'l1', name: 'Bug', color: 'red' } }],
            },
          ],
        },
      ],
    } as any);

    vi.mocked(useWorkspaceStore).mockReturnValue({
      members: [
        { user: { id: 'u1', fullName: 'Alice' } },
      ],
    } as any);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('renders all filter inputs', () => {
    render(<BoardFilters />);
    
    expect(screen.getByPlaceholderText(/Search tasks/i)).toBeInTheDocument();
    expect(screen.getByText('All Assignees')).toBeInTheDocument();
    expect(screen.getByText('All Priorities')).toBeInTheDocument();
    expect(screen.getByText('All Labels')).toBeInTheDocument();
    expect(screen.getByText('All Due Dates')).toBeInTheDocument();
  });

  it('extracts labels from columns', () => {
    render(<BoardFilters />);
    // "Bug" should be present as an option in the label dropdown
    expect(screen.getByText('Bug')).toBeInTheDocument();
  });

  it('calls setFilter when label filter changes', () => {
    render(<BoardFilters />);
    const selects = screen.getAllByRole('combobox');
    // The 4th select is Label filter
    fireEvent.change(selects[2], { target: { value: 'l1' } });
    expect(mockSetFilter).toHaveBeenCalledWith('labelId', 'l1');
  });

  it('calls setFilter when due date filter changes', () => {
    render(<BoardFilters />);
    const selects = screen.getAllByRole('combobox');
    // The 5th select is Due Date filter
    fireEvent.change(selects[3], { target: { value: 'today' } });
    expect(mockSetFilter).toHaveBeenCalledWith('dueDateRange', 'today');
  });
});
