import { useEffect, useRef } from 'react';
import { getSocket, connectSocket, disconnectSocket } from '../lib/socket';
import { useBoardStore } from '../stores/boardStore';
import type { Task, PresenceUser } from '../types';

export function useSocket(boardId: string | undefined) {
  const boardIdRef = useRef(boardId);
  const {
    onTaskCreated,
    onTaskUpdated,
    onTaskMoved,
    onTaskDeleted,
    setPresence,
  } = useBoardStore();

  useEffect(() => {
    boardIdRef.current = boardId;
  }, [boardId]);

  useEffect(() => {
    if (!boardId) return;

    connectSocket();
    const socket = getSocket();

    // Join board room
    socket.emit('board:join', boardId);

    // Task events
    const handleCreated = (data: { task: Task }) => {
      if (boardIdRef.current === boardId) {
        onTaskCreated(data.task);
      }
    };
    const handleUpdated = (data: { task: Task }) => {
      if (boardIdRef.current === boardId) {
        onTaskUpdated(data.task);
      }
    };
    const handleMoved = (data: { task: Task; previousColumnId: string }) => {
      if (boardIdRef.current === boardId) {
        onTaskMoved(data);
      }
    };
    const handleDeleted = (data: { taskId: string; columnId: string }) => {
      if (boardIdRef.current === boardId) {
        onTaskDeleted(data);
      }
    };

    // Presence
    const handlePresence = (data: { users: PresenceUser[] }) => {
      setPresence(data.users);
    };

    socket.on('task:created', handleCreated);
    socket.on('task:updated', handleUpdated);
    socket.on('task:moved', handleMoved);
    socket.on('task:deleted', handleDeleted);
    socket.on('presence:update', handlePresence);

    return () => {
      socket.emit('board:leave', boardId);
      socket.off('task:created', handleCreated);
      socket.off('task:updated', handleUpdated);
      socket.off('task:moved', handleMoved);
      socket.off('task:deleted', handleDeleted);
      socket.off('presence:update', handlePresence);
    };
  }, [boardId, onTaskCreated, onTaskUpdated, onTaskMoved, onTaskDeleted, setPresence]);

  useEffect(() => {
    return () => {
      disconnectSocket();
    };
  }, []);
}
