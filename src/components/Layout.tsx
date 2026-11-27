import React, { useState, useRef, useEffect } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  CheckSquare,
  Columns3,
  Calendar as CalendarIcon,
  Users,
  BarChart3,
  Settings,
  Search,
  Bell,
  ChevronDown,
  Plus,
  LogOut,
  Menu,
  X,
  Check,
  ChevronRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Avatar } from './Avatar';
import type { Activity, NavSection } from '../types';

interface LayoutProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  breadcrumbSub?: string;
  globalSearch: string;
  onGlobalSearchChange: (value: string) => void;
  onNewTaskClick: () => void;
  activities: Activity[];
  children: React.ReactNode;
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'tasks', label: 'My Tasks', icon: CheckSquare },
  { id: 'board', label: 'Kanban Board', icon: Columns3 },
  { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
  { id: 'team', label: 'Team Members', icon: Users },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Layout({
  activeSection,
  onNavigate,
  breadcrumbSub,
  globalSearch,
  onGlobalSearchChange,
  onNewTaskClick,
  activities,
  children,
}: LayoutProps) {
  const { user, workspaces, activeWorkspace, switchWorkspace, createWorkspace, logout } = useAuth();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [wsMenuOpen, setWsMenuOpen] = useState(false);
  const [creatingWs, setCreatingWs] = useState(false);
  const [newWsName, setNewWsName] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const wsMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) setNotifOpen(false);
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false);
      if (wsMenuRef.current && !wsMenuRef.current.contains(e.target as Node)) {
        setWsMenuOpen(false);
        setCreatingWs(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const currentNavLabel = NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'Dashboard';

  const handleCreateWorkspace = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newWsName.trim().length < 2) return;
    await createWorkspace(newWsName.trim());
    setNewWsName('');
    setCreatingWs(false);
    setWsMenuOpen(false);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#171923] text-white select-none">
      {/* Brand Lockup */}
      <div className="h-14 px-5 flex items-center justify-between border-b border-white/10 shrink-0">
        <button
          type="button"
          onClick={() => {
            onNavigate('dashboard');
            setMobileOpen(false);
          }}
          className="flex items-center gap-2.5 text-left"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            className="shrink-0"
          >
            <rect width="24" height="24" rx="6" fill="#635BDB" />
            <rect x="5" y="6" width="4" height="12" rx="1.5" fill="white" />
            <rect x="10.5" y="6" width="4" height="8" rx="1.5" fill="#C7C3FF" />
            <rect x="16" y="6" width="3.5" height="10" rx="1.5" fill="white" fillOpacity="0.85" />
          </svg>
          <span className="font-[var(--font-heading)] font-bold tracking-[0.06em] text-sm text-white">
            FLOWBOARD
          </span>
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-white/60 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Workspace Selector */}
      <div className="px-3.5 pt-4 pb-2 relative" ref={wsMenuRef}>
        <button
          type="button"
          onClick={() => setWsMenuOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 transition-colors text-left"
        >
          <div className="min-w-0">
            <div className="text-[11px] text-white/50 font-medium leading-tight">Workspace</div>
            <div className="text-xs font-semibold text-white truncate">
              {activeWorkspace?.name || 'Default Workspace'}
            </div>
          </div>
          <ChevronDown className="w-4 h-4 text-white/60 shrink-0" />
        </button>

        {wsMenuOpen && (
          <div className="absolute left-3.5 right-3.5 top-full mt-1.5 z-40 bg-[#1F2230] border border-white/12 rounded-lg shadow-xl py-1.5">
            <div className="px-3 py-1 text-[11px] font-medium text-white/45">
              Switch Workspace
            </div>
            <div className="max-h-40 overflow-y-auto subtle-scroll">
              {workspaces.map((ws) => (
                <button
                  key={ws._id}
                  type="button"
                  onClick={() => {
                    switchWorkspace(ws._id);
                    setWsMenuOpen(false);
                  }}
                  className="w-full px-3 py-2 flex items-center justify-between text-xs text-white/90 hover:bg-white/10 transition-colors text-left"
                >
                  <span className="truncate">{ws.name}</span>
                  {activeWorkspace?._id === ws._id && (
                    <Check className="w-3.5 h-3.5 text-[#8B83EA] shrink-0" />
                  )}
                </button>
              ))}
            </div>
            <div className="border-t border-white/10 mt-1 pt-1 px-2">
              {creatingWs ? (
                <form onSubmit={handleCreateWorkspace} className="p-1 space-y-1.5">
                  <input
                    type="text"
                    value={newWsName}
                    onChange={(e) => setNewWsName(e.target.value)}
                    placeholder="Workspace name..."
                    className="w-full px-2.5 py-1.5 text-xs bg-[#171923] border border-white/15 rounded text-white placeholder:text-white/40 focus:border-[#8B83EA] focus:outline-none"
                    autoFocus
                  />
                  <div className="flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      onClick={() => setCreatingWs(false)}
                      className="px-2 py-1 text-[11px] text-white/60 hover:text-white"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-2.5 py-1 text-[11px] font-semibold bg-[#635BDB] text-white rounded hover:bg-[#524BC7]"
                    >
                      Create
                    </button>
                  </div>
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => setCreatingWs(true)}
                  className="w-full flex items-center gap-1.5 px-2 py-1.5 text-xs text-[#8B83EA] hover:bg-white/5 rounded transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>New Workspace</span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Primary Sidebar Navigation */}
      <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto subtle-scroll" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-[#635BDB] text-white'
                  : 'text-white/70 hover:text-white hover:bg-white/[0.06]'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-white/55'}`} />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom User Profile */}
      {user && (
        <div className="p-3.5 border-t border-white/10 shrink-0">
          <div className="flex items-center justify-between gap-2.5">
            <button
              type="button"
              onClick={() => {
                onNavigate('settings');
                setMobileOpen(false);
              }}
              className="flex items-center gap-2.5 min-w-0 text-left group"
            >
              <Avatar src={user.avatar} name={user.name} size="sm" className="border-white/20" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-white truncate group-hover:text-[#8B83EA] transition-colors">
                  {user.name}
                </div>
                <div className="text-[11px] text-white/50 truncate">{user.role}</div>
              </div>
            </button>
            <button
              type="button"
              onClick={() => void logout()}
              title="Sign out"
              aria-label="Sign out"
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] text-[#20212B]">
      {/* Desktop Permanent Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#E8EAF0] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#171923]/55"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[82vw] h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-14 bg-white border-b border-[#E8EAF0] px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-1.5 rounded-lg text-[#777D8C] hover:text-[#20212B] hover:bg-[#F7F8FA]"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs sm:text-[13px] min-w-0">
              <span className="text-[#777D8C] truncate hidden sm:inline">
                {activeWorkspace?.name || 'Flowboard'}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-[#777D8C]/60 shrink-0 hidden sm:inline" />
              <button
                type="button"
                onClick={() => onNavigate(activeSection)}
                className={`font-medium whitespace-nowrap truncate ${
                  breadcrumbSub ? 'text-[#777D8C] hover:text-[#20212B]' : 'text-[#20212B] font-semibold'
                }`}
              >
                {currentNavLabel}
              </button>
              {breadcrumbSub && (
                <>
                  <ChevronRight className="w-3.5 h-3.5 text-[#777D8C]/60 shrink-0" />
                  <span className="font-semibold text-[#20212B] truncate">{breadcrumbSub}</span>
                </>
              )}
            </nav>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {/* Search Input */}
            <div className="relative hidden md:block w-56 lg:w-64">
              <Search className="w-3.5 h-3.5 text-[#777D8C] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => onGlobalSearchChange(e.target.value)}
                placeholder="Search tasks or keys..."
                className="w-full pl-8 pr-3 py-1.5 text-xs bg-[#F7F8FA] border border-[#E8EAF0] rounded-lg text-[#20212B] placeholder:text-[#777D8C] focus:bg-white focus:border-[#635BDB] focus:outline-none transition-colors"
              />
            </div>

            {/* Primary Create Action */}
            <button
              type="button"
              onClick={onNewTaskClick}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#635BDB] hover:bg-[#524BC7] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>New Task</span>
            </button>

            {/* Notifications Dropdown */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Workspace notifications"
                className="relative p-2 rounded-lg text-[#777D8C] hover:text-[#20212B] hover:bg-[#F7F8FA] transition-colors"
              >
                <Bell className="w-4 h-4" />
                {activities.length > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-[#635BDB]" />
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 bg-white border border-[#E8EAF0] rounded-xl shadow-lg z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#E8EAF0] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#20212B]">Recent Activity</span>
                    <span className="text-[11px] text-[#777D8C] tabular-nums">
                      {activities.length} updates
                    </span>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[#E8EAF0] subtle-scroll">
                    {activities.length === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-[#777D8C]">
                        No recent workspace activity yet.
                      </div>
                    ) : (
                      activities.slice(0, 8).map((act) => (
                        <div key={act._id} className="px-4 py-2.5 text-xs hover:bg-[#F7F8FA]">
                          <div className="text-[#20212B]">
                            <span className="font-semibold">
                              {act.userDetails?.name || 'Team member'}
                            </span>{' '}
                            <span className="text-[#777D8C]">{act.action}</span>
                          </div>
                          {act.details && (
                            <div className="text-[#777D8C] truncate mt-0.5">{act.details}</div>
                          )}
                          <div className="text-[11px] text-[#777D8C]/80 mt-0.5 tabular-nums">
                            {new Date(act.timestamp).toLocaleString(undefined, {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            {user && (
              <div className="relative" ref={userMenuRef}>
                <button
                  type="button"
                  onClick={() => setUserMenuOpen((prev) => !prev)}
                  aria-label="User menu"
                  className="flex items-center gap-2 p-1 rounded-lg hover:bg-[#F7F8FA] transition-colors"
                >
                  <Avatar src={user.avatar} name={user.name} size="sm" />
                  <ChevronDown className="w-3.5 h-3.5 text-[#777D8C] hidden sm:block" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 top-full mt-2 w-56 bg-white border border-[#E8EAF0] rounded-xl shadow-lg py-1.5 z-40">
                    <div className="px-3.5 py-2 border-b border-[#E8EAF0]">
                      <div className="text-xs font-semibold text-[#20212B] truncate">{user.name}</div>
                      <div className="text-[11px] text-[#777D8C] truncate">{user.email}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        onNavigate('settings');
                        setUserMenuOpen(false);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-[#20212B] hover:bg-[#F7F8FA] transition-colors"
                    >
                      Profile &amp; Workspace Settings
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setUserMenuOpen(false);
                        void logout();
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </header>

        {/* Page Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
