import { describe, it, expect, beforeEach } from 'vitest';
import { useBoardStore } from '../stores/boardStore';

describe('boardStore', () => {
  beforeEach(() => {
    useBoardStore.setState({ 
      boards: [], 
      currentBoard: null,
      columns: [],
      presence: [],
      isLoading: false 
    });
  });

  it('should initialize with empty state', () => {
    const state = useBoardStore.getState();
    expect(state.boards).toEqual([]);
    expect(state.currentBoard).toBeNull();
    expect(state.columns).toEqual([]);
    expect(state.isLoading).toBe(false);
  });

  it('should set current board', () => {
    const mockBoard = { id: 'b1', name: 'Board 1', workspaceId: 'w1', isArchived: false, position: 0, createdAt: '', updatedAt: '' };
    useBoardStore.getState().setCurrentBoard(mockBoard as any);
    
    expect(useBoardStore.getState().currentBoard).toEqual(mockBoard);
  });

  it('should handle onTaskCreated by appending to column tasks', () => {
    const mockTask = { id: 't1', title: 'Task 1', columnId: 'c1', position: 0 };
    useBoardStore.setState({ columns: [{ id: 'c1', tasks: [] } as any] });
    
    useBoardStore.getState().onTaskCreated(mockTask as any);
    
    const state = useBoardStore.getState();
    expect(state.columns[0]?.tasks).toHaveLength(1);
    expect(state.columns[0]?.tasks?.[0]).toEqual(mockTask);
  });

  it('should handle onTaskUpdated', () => {
    const mockTask = { id: 't1', title: 'Task 1', columnId: 'c1', position: 0 };
    useBoardStore.setState({ columns: [{ id: 'c1', tasks: [mockTask] } as any] });
    
    useBoardStore.getState().onTaskUpdated({ ...mockTask, title: 'Updated' } as any);
    
    const state = useBoardStore.getState();
    expect(state.columns[0]?.tasks?.[0]?.title).toBe('Updated');
  });

  it('should handle onTaskDeleted', () => {
    const mockTask = { id: 't1', title: 'Task 1', columnId: 'c1', position: 0 };
    useBoardStore.setState({ columns: [{ id: 'c1', tasks: [mockTask] } as any] });
    
    useBoardStore.getState().onTaskDeleted({ taskId: 't1', columnId: 'c1' });
    
    const state = useBoardStore.getState();
    expect(state.columns[0]?.tasks).toHaveLength(0);
  });
});
