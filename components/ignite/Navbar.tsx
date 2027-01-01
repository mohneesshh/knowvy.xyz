import { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { EVENT_INFO, NAV_LINKS } from '../data-ignite/eventData';
import { MagneticWrap } from './MagneticButton';

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[#111216]/8 bg-[#D8E3FC]/88 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 md:gap-8 lg:px-8">
        {/* Zone 1: Clean single-line event brand lockup without 27 badge */}
        <a
          href="#home"
          className="font-display text-xs font-extrabold tracking-tight text-[#111216] min-[360px]:text-sm sm:text-base whitespace-nowrap shrink-0"
        >
          IGNITE //localhost — BHOPAL
        </a>

        {/* Zone 2: Minimal single-line text links */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-6 lg:gap-7">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative py-1 text-sm font-medium text-[#111216]/80 transition-colors hover:text-[#111216] whitespace-nowrap shrink-0"
            >
              <span>{item.label}</span>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 left-0 h-[1.5px] w-full origin-left scale-x-0 bg-[#3B66F5] transition-transform duration-200 ease-out group-hover:scale-x-100"
              />
            </a>
          ))}
        </nav>

        {/* Zone 3: Minimal pill-shaped primary CTA */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          <MagneticWrap strength={0.18}>
            <a
              href={EVENT_INFO.urls.register}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#111216] px-5 py-2 text-xs font-semibold tracking-wide text-white transition-colors hover:bg-[#3B66F5] whitespace-nowrap shrink-0"
            >
              <span>Register now</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </MagneticWrap>
        </div>

        {/* Mobile menu toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-drawer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/85 text-[#111216] transition-colors hover:bg-white lg:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Mobile navigation drawer */}
      {mobileOpen && (
        <div
          id="mobile-nav-drawer"
          className="border-t border-[#111216]/10 bg-[#E6EEFE]/98 px-4 py-4 shadow-lg backdrop-blur-md lg:hidden"
        >
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-[44px] items-center rounded-xl px-3 text-base font-semibold text-[#111216] transition-colors hover:bg-white hover:text-[#3B66F5]"
              >
                {item.label}
              </a>
            ))}
            <a
              href={EVENT_INFO.urls.register}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="mt-2 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#111216] px-5 py-3 text-xs font-semibold tracking-wide text-white hover:bg-[#3B66F5]"
            >
              <span>Register now</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}

