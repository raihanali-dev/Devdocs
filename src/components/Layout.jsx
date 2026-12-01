import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard,
  Code2,
  FolderKanban,
  BookOpen,
  Target,
  BarChart3,
  LogOut,
  Menu,
  X,
  Terminal,
  ChevronRight,
  User,
} from 'lucide-react';

const navItems = [
  { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/dsa-tracker', label: 'DSA Tracker', icon: Code2 },
  { path: '/projects', label: 'Projects', icon: FolderKanban },
  { path: '/journal', label: 'Journal', icon: BookOpen },
  { path: '/goals', label: 'Goals', icon: Target },
  { path: '/analytics', label: 'Analytics', icon: BarChart3 },
];

const Layout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const currentRoute = navItems.find((item) => location.pathname === item.path);
  const pageTitle = currentRoute ? currentRoute.label : 'DevDock';

  const handleLogout = () => {
    setSidebarOpen(false);
    logout();
    navigate('/login');
  };

  const closeSidebar = () => setSidebarOpen(false);

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .map((part) => part[0])
        .join('')
        .toUpperCase()
        .slice(0, 2)
    : null;

  return (
    <div className="min-h-screen bg-dark-950 text-gray-100 flex">
      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden transition-opacity duration-300"
          onClick={closeSidebar}
          aria-hidden="true"
        />
      )}

      {/* Fixed Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 h-screen bg-dark-900 border-r border-dark-700/50 flex flex-col transition-transform duration-300 ease-in-out lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="h-16 px-6 flex items-center justify-between border-b border-dark-700/50 shrink-0">
          <NavLink
            to="/dashboard"
            onClick={closeSidebar}
            className="flex items-center gap-3 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-primary-600 to-accent-500 flex items-center justify-center shadow-lg shadow-primary-500/20 group-hover:shadow-primary-500/40 transition-shadow duration-300">
              <Terminal className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight gradient-text">
                DevDock
              </span>
              <p className="text-[10px] font-mono text-gray-500 leading-none">
                DEV WORKSPACE
              </p>
            </div>
          </NavLink>

          <button
            type="button"
            onClick={closeSidebar}
            className="p-1.5 rounded-lg text-gray-400 hover:text-gray-100 hover:bg-dark-800/60 lg:hidden transition-colors"
            aria-label="Close sidebar"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <p className="px-4 pb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
            Workspace
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={closeSidebar}
                className={() =>
                  `sidebar-link group justify-between ${isActive ? 'active' : ''}`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`w-5 h-5 transition-colors duration-300 ${
                      isActive
                        ? 'text-primary-400'
                        : 'text-gray-400 group-hover:text-gray-200'
                    }`}
                  />
                  <span className="text-sm font-medium">{item.label}</span>
                </span>
                {isActive && (
                  <ChevronRight className="w-4 h-4 text-primary-400 shrink-0" />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* User Profile & Logout Footer */}
        <div className="p-4 border-t border-dark-700/50 shrink-0 space-y-3">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-dark-800/40 border border-dark-700/40">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500/30 to-accent-500/30 border border-primary-500/40 flex items-center justify-center text-xs font-semibold text-primary-300 shrink-0">
              {userInitials || <User className="w-4 h-4 text-primary-300" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-gray-100 truncate">
                {user?.name || 'Developer'}
              </p>
              <p className="text-xs text-gray-400 truncate">
                {user?.email || 'Signed in'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:text-red-400 hover:bg-red-500/10 border border-transparent hover:border-red-500/20 transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:ml-64">
        {/* Minimal Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-dark-950/80 backdrop-blur-xl border-b border-dark-700/50 px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="p-2 -ml-2 rounded-xl text-gray-400 hover:text-gray-100 hover:bg-dark-800/60 lg:hidden transition-colors"
              aria-label="Open sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-lg sm:text-xl font-semibold text-gray-100 tracking-tight">
              {pageTitle}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-sm font-medium text-gray-200 leading-tight">
                {user?.name || 'Developer'}
              </span>
              {user?.email && (
                <span className="text-xs text-gray-500 leading-tight">
                  {user.email}
                </span>
              )}
            </div>
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-600/30 to-accent-500/30 border border-primary-500/40 flex items-center justify-center text-xs font-semibold text-primary-300">
              {userInitials || <User className="w-4 h-4 text-primary-300" />}
            </div>
          </div>
        </header>

        {/* Child Route Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default Layout;
