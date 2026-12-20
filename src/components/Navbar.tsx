import React from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  variant?: 'dark' | 'light';
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPath,
  onNavigate,
  variant = 'dark',
}) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const isDark = variant === 'dark';

  const handleLink = (e: React.MouseEvent, target: string) => {
    e.preventDefault();
    setMobileOpen(false);
    if (target.startsWith('#')) {
      if (currentPath !== '/') {
        onNavigate('/');
        setTimeout(() => {
          document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'smooth' });
        }, 80);
      } else {
        document.getElementById(target.slice(1))?.scrollIntoView({ behavior: 'smooth' });
      }
      return;
    }
    onNavigate(target);
  };

  return (
    <header
      className={`sticky top-0 z-40 border-b backdrop-blur-md transition-colors ${
        isDark
          ? 'border-[#C9A24D]/15 bg-[#0B1310]/90 text-[#F7F4EC]'
          : 'border-slate-200 bg-white/95 text-slate-900'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-line Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="font-display text-xl font-semibold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#C9A24D]"
        >
          FestiveLink
        </a>

        {/* Zone 2: 4 concise public navigation links */}
        <nav
          aria-label="Primary navigation"
          className={`hidden md:flex items-center gap-7 text-sm font-medium ${
            isDark ? 'text-[#D6D1C4]' : 'text-slate-600'
          }`}
        >
          <a
            href="#occasions"
            onClick={(e) => handleLink(e, '#occasions')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              isDark ? 'hover:text-white' : 'hover:text-slate-900'
            }`}
          >
            Occasions
          </a>
          <a
            href="#themes"
            onClick={(e) => handleLink(e, '#themes')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              isDark ? 'hover:text-white' : 'hover:text-slate-900'
            }`}
          >
            Themes
          </a>
          <a
            href="/team-card/demo-team-birthday"
            onClick={(e) => handleLink(e, '/team-card/demo-team-birthday')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              isDark ? 'hover:text-white' : 'hover:text-slate-900'
            }`}
          >
            3D Team Card
          </a>
          <a
            href="#pricing"
            onClick={(e) => handleLink(e, '#pricing')}
            className={`whitespace-nowrap shrink-0 transition-colors hover:underline underline-offset-4 ${
              isDark ? 'hover:text-white' : 'hover:text-slate-900'
            }`}
          >
            Pricing
          </a>
        </nav>

        {/* Zone 3: 1 Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/create')}
            className={`hidden sm:inline-flex items-center justify-center rounded-lg px-4 py-2 text-sm font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C9A24D] ${
              isDark
                ? 'bg-[#C9A24D] text-[#0B1310] hover:bg-[#D9B664]'
                : 'bg-[#0F241B] text-[#F7F4EC] hover:bg-[#173629]'
            }`}
          >
            Create a Card
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          className={`border-t px-6 py-4 md:hidden ${
            isDark
              ? 'border-[#C9A24D]/15 bg-[#0B1310] text-[#F7F4EC]'
              : 'border-slate-200 bg-white text-slate-900'
          }`}
        >
          <div className="flex flex-col gap-3 text-sm font-medium">
            <a href="#occasions" onClick={(e) => handleLink(e, '#occasions')} className="py-2">
              Occasions
            </a>
            <a href="#themes" onClick={(e) => handleLink(e, '#themes')} className="py-2">
              Themes
            </a>
            <a
              href="/team-card/demo-team-birthday"
              onClick={(e) => handleLink(e, '/team-card/demo-team-birthday')}
              className="py-2"
            >
              3D Team Card
            </a>
            <a href="#pricing" onClick={(e) => handleLink(e, '#pricing')} className="py-2">
              Pricing
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/create');
              }}
              className="mt-1 w-full rounded-lg bg-[#C9A24D] px-4 py-2.5 text-center font-semibold text-[#0B1310]"
            >
              Create a Card
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
