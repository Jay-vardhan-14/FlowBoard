import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../stores/authStore';
import { useWorkspaceStore } from '../../stores/workspaceStore';
import {
  LayoutDashboard,
  Kanban,
  Settings,
  LogOut,
  Plus,
  ChevronDown,
} from 'lucide-react';
import { useState, useEffect } from 'react';

export default function Sidebar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { workspaces, currentWorkspace, fetchWorkspaces, setCurrentWorkspace } =
    useWorkspaceStore();
  const [wsDropdownOpen, setWsDropdownOpen] = useState(false);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <aside className="w-[240px] h-screen flex flex-col bg-bg border-r border-border shrink-0">
      {/* Workspace Selector */}
      <div className="p-3 border-b border-border">
        <button
          onClick={() => setWsDropdownOpen(!wsDropdownOpen)}
          className="w-full flex items-center justify-between px-2 py-1.5 rounded
            hover:bg-bg-surface-hover transition-colors text-sm"
        >
          <span className="font-semibold text-text-primary truncate">
            {currentWorkspace?.name || 'Select Workspace'}
          </span>
          <ChevronDown className="w-4 h-4 text-text-tertiary shrink-0" />
        </button>

        {wsDropdownOpen && (
          <div className="mt-1 bg-bg-surface border border-border rounded shadow-lg
            max-h-48 overflow-y-auto animate-fade-in">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                onClick={() => {
                  setCurrentWorkspace(ws);
                  setWsDropdownOpen(false);
                  navigate(`/workspaces/${ws.id}`);
                }}
                className={`w-full text-left px-3 py-2 text-sm transition-colors
                  ${ws.id === currentWorkspace?.id
                    ? 'bg-accent-muted text-accent'
                    : 'text-text-secondary hover:bg-bg-surface-hover hover:text-text-primary'
                  }`}
              >
                {ws.name}
              </button>
            ))}
            <div className="border-t border-border">
              <button
                onClick={() => {
                  setWsDropdownOpen(false);
                  navigate('/workspaces/new');
                }}
                className="w-full flex items-center gap-2 px-3 py-2 text-sm text-text-secondary
                  hover:bg-bg-surface-hover hover:text-text-primary transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                New Workspace
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
        <NavItem
          to={currentWorkspace ? `/workspaces/${currentWorkspace.id}` : '/workspaces'}
          icon={<LayoutDashboard className="w-4 h-4" />}
          label="Dashboard"
          active={isActive(`/workspaces/${currentWorkspace?.id}`)}
        />
        <NavItem
          to={currentWorkspace ? `/workspaces/${currentWorkspace.id}/boards` : '/workspaces'}
          icon={<Kanban className="w-4 h-4" />}
          label="Boards"
          active={location.pathname.includes('/boards')}
        />
        <NavItem
          to={currentWorkspace ? `/workspaces/${currentWorkspace.id}/settings` : '/workspaces'}
          icon={<Settings className="w-4 h-4" />}
          label="Settings"
          active={location.pathname.includes('/settings')}
        />
      </nav>

      {/* User Section */}
      <div className="p-3 border-t border-border">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-full bg-bg-surface-active flex items-center justify-center
            text-xs font-medium text-text-secondary shrink-0">
            {user?.fullName?.charAt(0)?.toUpperCase() || '?'}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-text-primary truncate">{user?.fullName}</p>
            <p className="text-2xs text-text-tertiary truncate">{user?.email}</p>
          </div>
          <button
            onClick={handleLogout}
            className="p-1 rounded hover:bg-bg-surface-hover transition-colors text-text-tertiary hover:text-text-primary"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}

function NavItem({
  to,
  icon,
  label,
  active,
}: {
  to: string;
  icon: React.ReactNode;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      to={to}
      className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded text-sm transition-colors
        ${active
          ? 'bg-accent-muted text-accent'
          : 'text-text-secondary hover:text-text-primary hover:bg-bg-surface-hover'
        }`}
    >
      {icon}
      {label}
    </Link>
  );
}
