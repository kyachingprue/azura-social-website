'use client';

import {
  Bell,
  Home,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  User as UserIcon,
  X,
} from 'lucide-react';
import {type ReactNode, useEffect, useMemo, useRef, useState} from 'react';
import {Link, NavLink, useNavigate} from 'react-router-dom';
import {BrandMark} from '@/src/components/shared/BrandMark';
import {RoleSwitcher} from '@/src/components/shared/RoleSwitcher';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {VerifiedBadge} from '@/src/components/shared/VerifiedBadge';
import {Avatar} from '@/src/components/ui/Avatar';
import {getNavForRole} from '@/src/config/navigation';
import {ROLE_METADATA} from '@/src/constants';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useAutoRevealScroll} from '@/src/hooks/useAutoRevealScroll';
import {cn} from '@/src/lib/cn';
import {switchRole} from '@/src/store/slices/authSlice';
import {toggleSidebarCollapsed} from '@/src/store/slices/uiSlice';
import {UserRole} from '@/src/types';

interface DashboardLayoutProps {
  role: UserRole.BUSINESS_ACCOUNT | UserRole.MODERATOR | UserRole.ADMIN;
  sectionTitle: string;
  children: ReactNode;
}

export function DashboardLayout({
  role,
  sectionTitle,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  const {isScrolling: navScrolling, onScroll: onNavScroll} = useAutoRevealScroll();
  const collapsed = useAppSelector((s) => s.ui.isSidebarCollapsed);
  const currentRole = useAppSelector((s) => s.auth.currentRole);
  const users = useAppSelector((s) => s.auth.users);
  const unreadNotifications = useAppSelector(
    (s) => s.notifications.items.filter((n) => !n.isRead).length
  );
  const currentUser = useAppSelector((s) =>
    s.auth.users.find((u) => u.id === s.auth.currentUserId)
  );
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (currentRole !== role) {
      dispatch(switchRole(role));
    }
  }, [currentRole, role, dispatch]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        searchBoxRef.current &&
        !searchBoxRef.current.contains(event.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const navItems = getNavForRole(role);
  const meta = ROLE_METADATA[role];

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return {
        routes: navItems.slice(0, 4),
        matchedUsers: [],
      };
    }

    const routes = navItems.filter((item) =>
      item.label.toLowerCase().includes(q)
    );

    const matchedUsers =
      role === UserRole.ADMIN || role === UserRole.MODERATOR
        ? users
            .filter(
              (u) =>
                u.displayName.toLowerCase().includes(q) ||
                u.username.toLowerCase().includes(q) ||
                u.email.toLowerCase().includes(q)
            )
            .slice(0, 4)
        : [];

    return {routes, matchedUsers};
  }, [searchQuery, navItems, role, users]);

  const handleSearchSelect = (path: string) => {
    setSearchQuery('');
    setSearchFocused(false);
    navigate(path);
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900 dark:bg-[#050A17] dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:flex fixed inset-y-0 left-0 z-30 flex-col border-r border-slate-200/90 bg-white transition-all duration-150 dark:border-slate-800/80 dark:bg-[#0B1426]',
          collapsed ? 'w-20' : 'w-64'
        )}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200/80 px-4 dark:border-slate-800/80">
          <BrandMark to={meta.homePath} collapsed={collapsed} />
          <button
            type="button"
            onClick={() => dispatch(toggleSidebarCollapsed())}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer transition-colors"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" />
            ) : (
              <PanelLeftClose className="h-4 w-4" />
            )}
          </button>
        </div>

        <div className="px-4 pt-4 pb-1.5">
          {!collapsed && (
            <p className="text-[11px] font-semibold tracking-wide text-slate-400 dark:text-slate-500">
              {meta.shortLabel}
            </p>
          )}
        </div>

        <nav
          aria-label={`${meta.label} navigation`}
          onScroll={onNavScroll}
          className={cn(
            'flex-1 space-y-1 scroll-y-reveal px-3 pb-3',
            navScrolling && 'is-scrolling'
          )}
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === meta.homePath}
                title={collapsed ? item.label : undefined}
                className={({isActive}) =>
                  cn(
                    'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap',
                    collapsed && 'justify-center px-2',
                    isActive
                      ? 'bg-blue-600 text-white shadow-xs shadow-blue-600/20 dark:bg-blue-600 dark:text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                  )
                }
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-100 dark:border-slate-800/80">
            {!collapsed && (
              <p className="px-2 pb-1.5 text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                Social Network
              </p>
            )}
            <Link
              to="/"
              title={collapsed ? 'Main Social App' : undefined}
              className={cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-blue-600 hover:bg-blue-50 hover:text-blue-700 dark:text-cyan-400 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors whitespace-nowrap',
                collapsed && 'justify-center px-2'
              )}
            >
              <Home className="h-4.5 w-4.5 shrink-0" />
              {!collapsed && <span>Main Social Home</span>}
            </Link>
          </div>
        </nav>

        <div className="border-t border-slate-200/80 p-3 dark:border-slate-800/80">
          {currentUser && (
            <div className={cn('flex items-center gap-2.5 p-1.5', collapsed && 'justify-center')}>
              <Avatar name={currentUser.displayName} src={currentUser.avatarUrl} size="sm" />
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1">
                    <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {currentUser.displayName}
                    </p>
                    <VerifiedBadge role={role} isVerified={currentUser.isVerified} />
                  </div>
                  <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                    @{currentUser.username} · {meta.label}
                  </p>
                </div>
              )}
            </div>
          )}
          {!collapsed && (
            <div className="mt-2 flex items-center justify-between px-1.5 text-xs text-slate-500 dark:text-slate-400">
              <Link
                to="/about"
                className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors"
              >
                Architecture
              </Link>
              <Link
                to="/login"
                className="hover:text-blue-600 dark:hover:text-cyan-400 transition-colors"
              >
                Switch Login
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <aside
            className="flex h-full w-72 flex-col bg-white p-4 dark:bg-[#0B1426]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <BrandMark to={meta.homePath} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav
              onScroll={onNavScroll}
              className={cn(
                'mt-4 flex-1 space-y-1 scroll-y-reveal pb-3',
                navScrolling && 'is-scrolling'
              )}
            >
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end={item.path === meta.homePath}
                    onClick={() => setMobileOpen(false)}
                    className={({isActive}) =>
                      cn(
                        'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors',
                        isActive
                          ? 'bg-blue-600 text-white shadow-xs'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
                      )
                    }
                  >
                    <Icon className="h-4.5 w-4.5" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="mt-3 flex items-center gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-3 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-100/70 dark:border-cyan-800 dark:bg-blue-950/40 dark:text-cyan-300 dark:hover:bg-[#172847] transition-colors"
              >
                <Home className="h-4.5 w-4.5" />
                <span>Main Social Home</span>
              </Link>
            </nav>
          </aside>
        </div>
      )}

      {/* Content Area */}
      <div
        className={cn(
          'flex min-h-screen flex-col transition-all duration-150',
          collapsed ? 'lg:pl-20' : 'lg:pl-64'
        )}
      >
        {/* Crisp SaaS Top Navigation Bar */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-4 sm:px-6 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#0B1426]/95">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0D172B] dark:text-slate-200 dark:hover:bg-[#172847] cursor-pointer transition-colors"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>

            {/* Quick Workspace Search */}
            <div ref={searchBoxRef} className="relative hidden md:block w-64 xl:w-80">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSearchFocused(true);
                }}
                placeholder={`Search ${meta.shortLabel.toLowerCase()}...`}
                aria-label="Search dashboard routes or users"
                className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pr-3 pl-9 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#060D1B] dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:bg-[#0A1324] transition-colors"
              />

              {searchFocused && (
                <div className="absolute left-0 top-11 z-40 w-full rounded-xl border border-slate-200 bg-white p-2 shadow-lg dark:border-slate-800 dark:bg-[#0D182E]">
                  {searchResults.routes.length > 0 && (
                    <div>
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Pages
                      </p>
                      {searchResults.routes.map((route) => {
                        const Icon = route.icon;
                        return (
                          <button
                            key={route.path}
                            type="button"
                            onClick={() => handleSearchSelect(route.path)}
                            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer transition-colors"
                          >
                            <Icon className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
                            <span>{route.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {searchResults.matchedUsers.length > 0 && (
                    <div className="mt-1.5 border-t border-slate-100 pt-1.5 dark:border-slate-800">
                      <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Directory Accounts
                      </p>
                      {searchResults.matchedUsers.map((usr) => (
                        <button
                          key={usr.id}
                          type="button"
                          onClick={() =>
                            handleSearchSelect(
                              role === UserRole.ADMIN
                                ? `/admin/users/${usr.id}`
                                : `/moderator/users/${usr.id}`
                            )
                          }
                          className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 cursor-pointer transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <UserIcon className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                            <span className="truncate font-medium">{usr.displayName}</span>
                          </span>
                          <span className="shrink-0 font-mono text-[10px] text-slate-400">
                            @{usr.username}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  {searchResults.routes.length === 0 &&
                    searchResults.matchedUsers.length === 0 && (
                      <p className="px-2 py-2 text-xs text-slate-500 dark:text-slate-400">
                        No matching pages or users found.
                      </p>
                    )}
                </div>
              )}
            </div>

            {/* Mobile / Tablet Title */}
            <div className="flex md:hidden items-center gap-2 text-sm min-w-0">
              <h1 className="font-display font-semibold text-slate-900 dark:text-slate-100 truncate">
                {sectionTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/notifications"
              aria-label="Notifications"
              className="relative hidden sm:inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors"
            >
              <Bell className="h-4 w-4" />
              {unreadNotifications > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white tabular-nums">
                  {unreadNotifications}
                </span>
              )}
            </Link>
            <Link
              to="/"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:bg-[#0D172B] dark:text-slate-200 dark:hover:bg-[#172847] dark:hover:text-cyan-300 whitespace-nowrap shrink-0 transition-colors"
            >
              <Home className="h-3.5 w-3.5 text-blue-600 dark:text-cyan-400" />
              <span className="hidden sm:inline">Social App</span>
            </Link>
            <RoleSwitcher />
            <ThemeToggle compact />
            {currentUser && (
              <Link
                to="/profile"
                className="hidden xl:flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 py-1 pr-2.5 pl-1.5 hover:bg-slate-100 dark:border-slate-800 dark:bg-[#0D172B] dark:hover:bg-[#172847] transition-colors"
              >
                <Avatar name={currentUser.displayName} src={currentUser.avatarUrl} size="xs" />
                <span className="max-w-[110px] truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {currentUser.displayName}
                </span>
                <VerifiedBadge role={role} isVerified={currentUser.isVerified} />
              </Link>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
