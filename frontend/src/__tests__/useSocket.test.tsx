import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook } from '@testing-library/react';
import { useSocket } from '../hooks/useSocket';
import * as socketLib from '../lib/socket';
import { useBoardStore } from '../stores/boardStore';

vi.mock('../lib/socket', () => ({
  getSocket: vi.fn(),
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
}));

describe('useSocket', () => {
  const mockSocket = {
    emit: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    (socketLib.getSocket as any).mockReturnValue(mockSocket);
    useBoardStore.setState({ 
      onTaskCreated: vi.fn(),
      onTaskUpdated: vi.fn(),
      onTaskMoved: vi.fn(),
      onTaskDeleted: vi.fn(),
      setPresence: vi.fn(),
    });
  });

  it('should not connect if boardId is undefined', () => {
    renderHook(() => useSocket(undefined));
    expect(socketLib.connectSocket).not.toHaveBeenCalled();
  });

  it('should connect and join board room when boardId is provided', () => {
    renderHook(() => useSocket('board1'));
    
    expect(socketLib.connectSocket).toHaveBeenCalled();
    expect(mockSocket.emit).toHaveBeenCalledWith('board:join', 'board1');
    expect(mockSocket.on).toHaveBeenCalledWith('task:created', expect.any(Function));
  });

  it('should cleanup on unmount', () => {
    const { unmount } = renderHook(() => useSocket('board1'));
    
    unmount();
    
    expect(mockSocket.emit).toHaveBeenCalledWith('board:leave', 'board1');
    expect(mockSocket.off).toHaveBeenCalledWith('task:created', expect.any(Function));
    expect(socketLib.disconnectSocket).toHaveBeenCalled();
  });
});
