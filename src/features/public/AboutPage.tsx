'use client';

import {ArrowRight, Briefcase, ShieldAlert, ShieldCheck, User} from 'lucide-react';
import {Link, useNavigate} from 'react-router-dom';
import {BrandMark} from '@/src/components/shared/BrandMark';
import {ThemeToggle} from '@/src/components/shared/ThemeToggle';
import {Button} from '@/src/components/ui/Button';
import {ROLE_METADATA} from '@/src/constants';
import {useAppDispatch} from '@/src/hooks/useAppStore';
import {useDocumentMeta} from '@/src/hooks/useDocumentMeta';
import {switchRole} from '@/src/store/slices/authSlice';
import {UserRole} from '@/src/types';

export function AboutPage() {
  useDocumentMeta(
    'Platform Architecture',
    'Discover Azura Social: visual social networking paired with Business, Moderator, and Admin SaaS workspaces.'
  );

  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const enterRole = (role: UserRole) => {
    dispatch(switchRole(role));
    navigate(ROLE_METADATA[role].homePath);
  };

  const roles = [
    {role: UserRole.NORMAL_USER, icon: User},
    {role: UserRole.BUSINESS_ACCOUNT, icon: Briefcase},
    {role: UserRole.MODERATOR, icon: ShieldAlert},
    {role: UserRole.ADMIN, icon: ShieldCheck},
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-[#060D1B] dark:text-slate-100">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B1426]/95">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6">
          <BrandMark to="/about" />
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300">
            <Link to="/" className="hover:text-blue-600 dark:hover:text-cyan-400 whitespace-nowrap">
              Social Feed
            </Link>
            <Link to="/explore" className="hover:text-blue-600 dark:hover:text-cyan-400 whitespace-nowrap">
              Explore
            </Link>
            <Link to="/reels" className="hover:text-blue-600 dark:hover:text-cyan-400 whitespace-nowrap">
              Reels
            </Link>
            <Link to="/login" className="hover:text-blue-600 dark:hover:text-cyan-400 whitespace-nowrap">
              Sign In
            </Link>
          </nav>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeToggle compact />
            <Button size="sm" onClick={() => enterRole(UserRole.NORMAL_USER)}>
              Open App
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-16">
        {/* Hero Split */}
        <section className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          <div className="flex flex-col justify-center lg:col-span-6 space-y-5">
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              Visual networking engineered for creators, brands, and trust teams.
            </h1>
            <p className="text-base leading-relaxed text-slate-600 dark:text-slate-300 max-w-xl">
              Azura Social pairs an Instagram-inspired consumer community with three role-isolated SaaS consoles for business intelligence, content moderation, and platform governance.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Button size="lg" onClick={() => enterRole(UserRole.NORMAL_USER)}>
                Launch Social Feed
                <ArrowRight className="h-4 w-4" />
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={() => enterRole(UserRole.BUSINESS_ACCOUNT)}
              >
                Explore Business Suite
              </Button>
            </div>
          </div>

          <div className="lg:col-span-6 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
            <img
              src="/images/feed_coastal_architecture_1797269531975.jpg"
              alt="Architectural visual story on Azura Social"
              className="h-full min-h-[280px] w-full object-cover"
            />
          </div>
        </section>

        {/* 4 Role Workspaces */}
        <section className="space-y-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">
              Four Role-Scoped Experiences
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Jump directly into any role perspective with independent navigation and interactive mock workflows.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map(({role, icon: Icon}) => {
              const meta = ROLE_METADATA[role];
              return (
                <div
                  key={role}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#0B1426]"
                >
                  <div>
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-cyan-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 font-display text-base font-bold text-slate-900 dark:text-slate-100">
                      {meta.label}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {meta.summary}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-5 w-full"
                    onClick={() => enterRole(role)}
                  >
                    Enter {meta.shortLabel}
                  </Button>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
