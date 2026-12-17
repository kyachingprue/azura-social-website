'use client';

import {
  Bell,
  Bookmark,
  Briefcase,
  ChevronRight,
  Compass,
  Film,
  Home,
  MessageCircle,
  Plus,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {type ReactNode, useEffect, useMemo, useRef, useState} from 'react';
import {Link, NavLink, useLocation, useNavigate} from 'react-router-dom';
import {BrandMark} from '@/src/components/shared/BrandMark';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {Avatar} from '@/src/components/ui/Avatar';
import {NotificationMenu} from '@/src/components/shared/NotificationMenu';
import {COMMUNITY_SPACES, ROLE_METADATA} from '@/src/constants';
import {CreatePostModal} from '@/src/features/feed/components/CreatePostModal';
import {ReportModal} from '@/src/features/feed/components/ReportModal';
import {useAppDispatch, useAppSelector} from '@/src/hooks/useAppStore';
import {useInboxSummary} from '@/src/hooks/useInboxSummary';
import {useAutoRevealScroll} from '@/src/hooks/useAutoRevealScroll';
import {cn} from '@/src/lib/cn';
import {
  selectCurrentUser,
  selectFeedCategory,
  selectUsers,
} from '@/src/store/selectors';
import {switchRole} from '@/src/store/slices/authSlice';
import {setFeedCategory} from '@/src/store/slices/feedSlice';
import {setActiveSearchQuery, setCreatePostOpen} from '@/src/store/slices/uiSlice';
import {UserRole} from '@/src/types';

export function SocialLayout({children}: {children: ReactNode}) {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchFocused, setSearchFocused] = useState(false);

  const {isScrolling: sidebarScrolling, onScroll: onSidebarScroll} =
    useAutoRevealScroll();
  const {isScrolling: drawerScrolling, onScroll: onDrawerScroll} =
    useAutoRevealScroll();

  const users = useAppSelector(selectUsers);
  const currentUser = useAppSelector(selectCurrentUser);
  const activeCategory = useAppSelector(selectFeedCategory);
  const {unreadNotifications, unreadMessages, refresh: refreshInbox} =
    useInboxSummary();
  const savedCount = useAppSelector((s) => s.feed.savedPostIds.length);
  const searchQuery = useAppSelector((s) => s.ui.activeSearchQuery);

  const matchingPeople = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return users.filter((u) => u.status === 'active').slice(0, 4);
    return users
      .filter(
        (u) =>
          u.displayName.toLowerCase().includes(q) ||
          u.username.toLowerCase().includes(q) ||
          u.bio.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [users, searchQuery]);

  // Cmd/Ctrl + K quick focus on top search input & outside click close
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        setSearchFocused(true);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchFocused(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const mobileTabs = [
    {label: 'Home', path: '/', icon: Home},
    {label: 'Explore', path: '/explore', icon: Compass},
    {label: 'Reels', path: '/reels', icon: Film},
    {label: 'Messages', path: '/messages', icon: MessageCircle},
    {label: 'Alerts', path: '/notifications', icon: Bell},
    {label: 'Profile', path: '/profile', icon: User},
  ];

  const isSavedView = location.pathname === '/' && activeCategory === 'saved';

  const renderLeftRailContent = (onNavigateItem?: () => void) => (
    <>
      {/* Primary Nav Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-3 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
        <nav aria-label="Social sidebar navigation" className="space-y-1">
          <NavLink
            to="/"
            end
            onClick={() => {
              if (activeCategory === 'saved') dispatch(setFeedCategory('all'));
              onNavigateItem?.();
            }}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive && !isSavedView
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <Home className="h-4.5 w-4.5 shrink-0" />
              <span>Home</span>
            </span>
          </NavLink>

          <NavLink
            to="/explore"
            onClick={onNavigateItem}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <Compass className="h-4.5 w-4.5 shrink-0" />
              <span>Explore</span>
            </span>
          </NavLink>

          <NavLink
            to="/reels"
            onClick={onNavigateItem}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <Film className="h-4.5 w-4.5 shrink-0" />
              <span>Reels</span>
            </span>
          </NavLink>

          <button
            type="button"
            onClick={() => {
              dispatch(setFeedCategory('saved'));
              if (location.pathname !== '/') navigate('/');
              onNavigateItem?.();
            }}
            className={cn(
              'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap cursor-pointer',
              isSavedView
                ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
            )}
          >
            <span className="flex items-center gap-3">
              <Bookmark className="h-4.5 w-4.5 shrink-0" />
              <span>Saved Posts</span>
            </span>
            {savedCount > 0 && (
              <span
                className={cn(
                  'font-mono text-xs tabular-nums',
                  isSavedView ? 'text-white/90' : 'text-slate-400 dark:text-slate-500'
                )}
              >
                {savedCount}
              </span>
            )}
          </button>

          <NavLink
            to="/messages"
            onClick={onNavigateItem}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <MessageCircle className="h-4.5 w-4.5 shrink-0" />
              <span>Messages</span>
            </span>
            {unreadMessages > 0 && (
              <span className="font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                {unreadMessages}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/notifications"
            onClick={onNavigateItem}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <Bell className="h-4.5 w-4.5 shrink-0" />
              <span>Notifications</span>
            </span>
            {unreadNotifications > 0 && (
              <span className="font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </NavLink>

          <NavLink
            to="/profile"
            onClick={onNavigateItem}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <User className="h-4.5 w-4.5 shrink-0" />
              <span>My Profile</span>
            </span>
          </NavLink>

          <NavLink
            to="/settings"
            onClick={onNavigateItem}
            className={({isActive}) =>
              cn(
                'flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-all whitespace-nowrap',
                isActive
                  ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300'
              )
            }
          >
            <span className="flex items-center gap-3">
              <Settings className="h-4.5 w-4.5 shrink-0" />
              <span>Settings</span>
            </span>
          </NavLink>
        </nav>

        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800/80 space-y-2">
          <button
            type="button"
            onClick={() => {
              dispatch(setCreatePostOpen(true));
              onNavigateItem?.();
            }}
            className="flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-blue-500 px-4 text-sm font-semibold text-white shadow-sm hover:from-blue-700 hover:to-blue-600 transition-all cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4 shrink-0" />
            <span>Create Post</span>
          </button>

          {currentUser?.role === UserRole.BUSINESS_ACCOUNT && (
            <Link
              to="/business"
              onClick={onNavigateItem}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-cyan-800/60 dark:bg-blue-950/40 dark:text-cyan-300 dark:hover:bg-blue-950/70 transition-colors whitespace-nowrap"
            >
              <Briefcase className="h-3.5 w-3.5 shrink-0" />
              <span>Business SaaS Suite</span>
            </Link>
          )}
          {currentUser?.role === UserRole.MODERATOR && (
            <Link
              to="/moderator"
              onClick={onNavigateItem}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-cyan-800/60 dark:bg-blue-950/40 dark:text-cyan-300 dark:hover:bg-blue-950/70 transition-colors whitespace-nowrap"
            >
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
              <span>Moderator Console</span>
            </Link>
          )}
          {currentUser?.role === UserRole.ADMIN && (
            <Link
              to="/admin"
              onClick={onNavigateItem}
              className="flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50/70 px-3 text-xs font-semibold text-blue-700 hover:bg-blue-100 dark:border-cyan-800/60 dark:bg-blue-950/40 dark:text-cyan-300 dark:hover:bg-blue-950/70 transition-colors whitespace-nowrap"
            >
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>Admin Console</span>
            </Link>
          )}
        </div>
      </div>

      {/* Shortcuts Card */}
      <div className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xs dark:border-slate-800/80 dark:bg-[#0B1426]">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Shortcuts
          </h2>
          <Link
            to="/explore"
            onClick={onNavigateItem}
            className="text-xs font-medium text-blue-600 hover:underline dark:text-cyan-400"
          >
            Explore
          </Link>
        </div>
        <div className="mt-3 space-y-1.5">
          {COMMUNITY_SPACES.slice(0, 4).map((space) => (
            <button
              key={space.id}
              type="button"
              onClick={() => {
                dispatch(setFeedCategory(space.category));
                if (location.pathname !== '/') navigate('/');
                onNavigateItem?.();
              }}
              className="flex w-full items-center justify-between gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-[#172847] dark:hover:text-cyan-300 transition-colors cursor-pointer group"
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <img
                  src={space.thumbnailUrl}
                  alt={space.name}
                  referrerPolicy="no-referrer"
                  className="h-7 w-7 rounded-lg object-cover shrink-0 ring-1 ring-slate-200 dark:ring-slate-700"
                />
                <span className="truncate text-xs font-medium text-slate-700 group-hover:text-slate-900 dark:text-slate-200 dark:group-hover:text-cyan-300">
                  {space.name}
                </span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-cyan-400" />
            </button>
          ))}
        </div>
      </div>

      {/* Workspace / Azura+ Promo Card */}
      <div className="rounded-2xl border border-blue-200/80 bg-gradient-to-br from-blue-50 via-white to-cyan-50/70 p-4 shadow-xs dark:border-blue-900/50 dark:from-[#0E1B36] dark:via-[#0B1426] dark:to-[#0A192F]">
        <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
          {currentUser?.role && currentUser.role !== UserRole.NORMAL_USER
            ? ROLE_METADATA[currentUser.role].shortLabel
            : 'Upgrade to Azura+'}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          {currentUser?.role && currentUser.role !== UserRole.NORMAL_USER
            ? 'Jump straight into your verified role workspace, live telemetry, and governance tools.'
            : 'Unlock creator analytics, post scheduling, and verified brand suite capabilities.'}
        </p>
        <button
          type="button"
          onClick={() => {
            if (currentUser?.role && currentUser.role !== UserRole.NORMAL_USER) {
              navigate(ROLE_METADATA[currentUser.role].homePath);
            } else {
              dispatch(switchRole(UserRole.BUSINESS_ACCOUNT));
              navigate('/business');
            }
            onNavigateItem?.();
          }}
          className="mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 px-3 text-xs font-semibold text-white shadow-xs hover:from-blue-700 hover:to-cyan-600 transition-all cursor-pointer"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>
            {currentUser?.role && currentUser.role !== UserRole.NORMAL_USER
              ? 'Open Workspace'
              : 'Explore Business+'}
          </span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 dark:bg-[#050A17] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-md dark:border-slate-800/80 dark:bg-[#081022]/95">
        <div className="mx-auto flex h-14 sm:h-16 max-w-[1440px] items-center gap-3 px-3 sm:px-6">
          <div className="shrink-0">
            <BrandMark to="/" />
          </div>

          <div className="flex min-w-0 flex-1 justify-center">
            <div ref={searchContainerRef} className="relative hidden w-full max-w-xl md:block">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  setSearchFocused(false);
                  if (location.pathname !== '/explore') navigate('/explore');
                }}
                className="relative flex items-center"
              >
                <Search className="pointer-events-none absolute left-3 h-4 w-4 text-slate-400" />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onChange={(e) => {
                    dispatch(setActiveSearchQuery(e.target.value));
                    setSearchFocused(true);
                  }}
                  placeholder="Search Azura..."
                  aria-label="Search Azura Social"
                  className="h-10 w-full rounded-xl border border-slate-200 bg-slate-100/80 pl-10 pr-12 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-[#0D172B] dark:text-slate-100 dark:focus:border-cyan-500 dark:focus:bg-[#0B1426]"
                />
                <kbd className="pointer-events-none absolute right-2 hidden items-center rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-500 xl:inline-flex dark:border-slate-700 dark:bg-[#081022] dark:text-slate-400">
                  ⌘K
                </kbd>
              </form>

              {searchFocused && (
                <div className="absolute left-0 right-0 top-12 z-40 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-[#0D182E]">
                  <p className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {searchQuery.trim() ? 'Matching People' : 'Discover People'}
                  </p>
                  {matchingPeople.length === 0 ? (
                    <p className="px-2 py-2 text-xs text-slate-500 dark:text-slate-400">
                      No matching people.
                    </p>
                  ) : (
                    <div className="space-y-0.5">
                      {matchingPeople.map((person) => (
                        <button
                          key={person.id}
                          type="button"
                          onClick={() => {
                            setSearchFocused(false);
                            navigate(`/profile/${person.id}`);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-xl px-2 py-1.5 text-left hover:bg-slate-100 dark:hover:bg-[#172847]"
                        >
                          <Avatar name={person.displayName} src={person.avatarUrl} size="xs" />
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {person.displayName}
                            </p>
                            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                              @{person.username}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <ThemeToggle compact />
            <Link
              to="/messages"
              aria-label="Messages"
              className="relative grid h-9 w-9 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-blue-600 dark:border-slate-800 dark:bg-[#0D172B] dark:text-slate-300 dark:hover:bg-[#172847] dark:hover:text-cyan-300"
            >
              <MessageCircle className="h-4.5 w-4.5" />
              {unreadMessages > 0 && (
                <span className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
                  {unreadMessages}
                </span>
              )}
            </Link>
            <NotificationMenu
              unreadCount={unreadNotifications}
              onNotificationsRead={refreshInbox}
            />
            {currentUser && (
              <Link
                to="/profile"
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0D172B] dark:hover:bg-[#172847]"
              >
                <Avatar name={currentUser.displayName} src={currentUser.avatarUrl} size="xs" />
                <span className="hidden max-w-[110px] truncate text-xs font-semibold text-slate-900 lg:inline dark:text-slate-100">
                  {currentUser.displayName}
                </span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer (< md) */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs md:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            onScroll={onDrawerScroll}
            className={cn(
              'flex h-full w-72 max-w-[85vw] flex-col gap-4 bg-slate-100 p-4 dark:bg-[#050A17] scroll-y-reveal',
              drawerScrolling && 'is-scrolling'
            )}
          >
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <BrandMark to="/" />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-300 cursor-pointer"
              >
                <X className="h-4.5 w-4.5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                setMobileMenuOpen(false);
                if (location.pathname !== '/explore') navigate('/explore');
              }}
              className="relative"
            >
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => dispatch(setActiveSearchQuery(e.target.value))}
                placeholder="Search creators or #tags..."
                className="h-9 w-full rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none dark:border-slate-800 dark:bg-[#0B1426] dark:text-slate-100"
              />
            </form>

            <div className="space-y-4">
              {renderLeftRailContent(() => setMobileMenuOpen(false))}
            </div>
          </aside>
        </div>
      )}

      {/* Main 3-Column Container Shell */}
      <div className="mx-auto flex max-w-[1440px] items-start gap-4 md:gap-5 lg:gap-6 px-3 py-4 sm:px-6 sm:py-5 pb-20 md:pb-8">
        {/* Left Navigation & Shortcuts Column (Auto-reveal vertical scroll) */}
        <aside
          onScroll={onSidebarScroll}
          className={cn(
            'hidden md:flex w-52 lg:w-60 xl:w-64 shrink-0 flex-col gap-4 sticky top-20 self-start max-h-[calc(100vh-5.75rem)] pr-0.5 scroll-y-reveal',
            sidebarScrolling && 'is-scrolling'
          )}
        >
          {renderLeftRailContent()}
        </aside>

        {/* Center / Route Content Area */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 grid h-14 grid-cols-6 border-t border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#081022]/95"
      >
        {mobileTabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.path}
              to={tab.path}
              end={tab.path === '/'}
              onClick={() => {
                if (tab.path === '/' && activeCategory === 'saved') {
                  dispatch(setFeedCategory('all'));
                }
              }}
              className={({isActive}) =>
                cn(
                  'flex min-w-0 flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors',
                  isActive && !(tab.path === '/' && isSavedView)
                    ? 'text-blue-600 dark:text-cyan-400'
                    : 'text-slate-500 dark:text-slate-400'
                )
              }
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {tab.path === '/messages' && unreadMessages > 0 && (
                  <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
                    {unreadMessages > 99 ? '99+' : unreadMessages}
                  </span>
                )}
                {tab.path === '/notifications' && unreadNotifications > 0 && (
                  <span className="absolute -right-2 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-blue-600 px-1 text-[9px] font-bold text-white">
                    {unreadNotifications > 99 ? '99+' : unreadNotifications}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate">{tab.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <CreatePostModal />
      <ReportModal />
    </div>
  );
}
