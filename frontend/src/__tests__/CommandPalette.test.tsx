import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import CommandPalette from '../components/layout/CommandPalette';
import { useWorkspaceStore } from '../stores/workspaceStore';
import { useBoardStore } from '../stores/boardStore';
import { vi } from 'vitest';

// Mock the stores
vi.mock('../stores/workspaceStore');
vi.mock('../stores/boardStore');

describe('CommandPalette', () => {
  beforeEach(() => {
    vi.mocked(useWorkspaceStore).mockReturnValue({
      currentWorkspace: { id: 'ws1', name: 'Workspace 1' },
      workspaces: [{ id: 'ws1', name: 'Workspace 1' }],
      members: [
        { id: 'm1', role: 'admin', user: { id: 'u1', fullName: 'Alice', email: 'alice@test.com' } }
      ],
    } as any);

    vi.mocked(useBoardStore).mockReturnValue({
      boards: [{ id: 'b1', name: 'Board 1' }],
      columns: [
        {
          id: 'c1',
          name: 'To Do',
          tasks: [{ id: 't1', title: 'Test Task 1', boardId: 'b1' }],
        },
      ],
    } as any);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const renderComponent = (isOpen = true) => {
    return render(
      <BrowserRouter>
        <CommandPalette isOpen={isOpen} onClose={() => {}} />
      </BrowserRouter>
    );
  };

  it('does not render when isOpen is false', () => {
    renderComponent(false);
    expect(screen.queryByPlaceholderText(/Search/i)).not.toBeInTheDocument();
  });

  it('renders correctly when isOpen is true', () => {
    renderComponent(true);
    expect(screen.getByPlaceholderText(/Search/i)).toBeInTheDocument();
  });

  it('searches for tasks and members', () => {
    renderComponent(true);
    const input = screen.getByPlaceholderText(/Search/i);
    
    // Search for a task
    fireEvent.change(input, { target: { value: 'Test Task' } });
    expect(screen.getByText('Test Task 1')).toBeInTheDocument();
    
    // Search for a member
    fireEvent.change(input, { target: { value: 'Alice' } });
    expect(screen.getByText('Alice')).toBeInTheDocument();
  });
});
