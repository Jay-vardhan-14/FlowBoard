import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore } from '../stores/authStore';

describe('authStore', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false });
  });

  it('should initialize with null user and false authentication', () => {
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });

  it('should set user', () => {
    const mockUser = { id: '1', email: 'test@test.com', fullName: 'Test User' };
    
    useAuthStore.getState().setUser(mockUser as any);
    
    const state = useAuthStore.getState();
    expect(state.user).toEqual(mockUser);
  });

  it('should clear user on logout', () => {
    useAuthStore.setState({ 
      user: { id: '1', email: 'test@test.com', fullName: 'Test', createdAt: '', authProvider: 'local', avatarUrl: null }, 
      isAuthenticated: true
    });
    
    useAuthStore.getState().logout();
    
    const state = useAuthStore.getState();
    expect(state.user).toBeNull();
    expect(state.isAuthenticated).toBe(false);
  });
});
