"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight, ChevronDown, UserRound, LogOut } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Menu as Dropdown } from "@base-ui/react/menu";

import { ThemeToggle } from "./ThemeToggle";
import { Logo } from "@/components/shared/Logo";

const NAV_LINKS = [
  { name: "About", href: "/#about" },
  { name: "What We Do", href: "/#what-we-do" },
  { name: "Events", href: "/#past-events" },
  { name: "Gallery", href: "/#gallery" },
  { name: "Team", href: "/#team" },
  { name: "Milestones", href: "/#achievements" },
  { name: "Join Us", href: "/#join" },
  { name: "Join Core Team", href: "/#core-team" },
];

/* Pages outside the home page, listed under "New". */
type NewLink = { name: string; href: string; page?: boolean };

const PUBLIC_NEW_LINKS: NewLink[] = [
  // `page` links are built by the Worker, so they need a normal page load.
  { name: "Events calendar", href: "/events", page: true },
  { name: "Blog", href: "/blog", page: true },
  { name: "Businesses", href: "/business", page: true },
  { name: "Card Maker", href: "/card-maker" },
  { name: "Privacy", href: "/privacy" },
  { name: "Terms", href: "/terms" },
];

const AUTH_ENABLED = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);

/** Checks for a Supabase auth token without loading the Supabase client bundle. */
function hasStoredAuthToken(): boolean {
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (key && /^sb-.+-auth-token$/.test(key)) return true;
    }
  } catch {
    // Storage blocked (e.g. strict privacy mode).
  }
  return false;
}

export function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [staff, setStaff] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Load Supabase in the navbar only when a sign-in token is already present,
  // keeping public pages free of the auth bundle for signed-out visitors.
  useEffect(() => {
    if (!AUTH_ENABLED) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;

    async function syncSession() {
      if (!hasStoredAuthToken()) {
        if (active) setSignedIn(false);
        return;
      }
      const { supabase, staffRole } = await import("@/lib/supabase");
      if (!active) return;
      const { data } = await supabase.auth.getSession();
      if (active) setSignedIn(Boolean(data.session));
      if (data.session) {
        const role = await staffRole(data.session.user.id);
        if (active) setStaff(Boolean(role));
      }
      if (!unsubscribe) {
        const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
          if (active) setSignedIn(Boolean(session));
        });
        unsubscribe = () => listener.subscription.unsubscribe();
      }
    }

    void syncSession();
    const onStorage = () => {
      void syncSession();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      active = false;
      window.removeEventListener("storage", onStorage);
      unsubscribe?.();
    };
  }, [pathname]);

  async function handleSignOut() {
    setMobileOpen(false);
    const { afterSignOut, supabase } = await import("@/lib/supabase");
    afterSignOut.url = "/login";
    await supabase.auth.signOut();
    setSignedIn(false);
  }

  const accountLinks = !AUTH_ENABLED
    ? []
    : signedIn
      ? [
          { name: "My profile", href: "/app/profile" },
          { name: "Users", href: "/app/members" },
          { name: "My business", href: "/app/business" },
          ...(staff ? [{ name: "Admin", href: "/app/admin" }] : []),
        ]
      : [{ name: "Sign in", href: "/login" }];

  const newLinks: NewLink[] = [...accountLinks, ...PUBLIC_NEW_LINKS];

  // Lock body scroll while the mobile drawer is open
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  /** Navigates to home screen top, or smoothly scrolls to top if already on home */
  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    setMobileOpen(false);
    if (pathname === "/") {
      e.preventDefault();
      if (window.location.hash) {
        window.history.pushState(null, "", "/");
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 select-none">
        <motion.div
          initial={{ y: -24, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
          className={`mx-auto flex max-w-[1240px] items-center justify-between gap-4 px-6 transition-all duration-300 md:px-10 ${scrolled ? "py-3" : "py-5"
            }`}
        >
          {/* Wordmark — moves to home screen top */}
          <Link
            href="/"
            onClick={handleLogoClick}
            className="group flex shrink-0 cursor-pointer items-center"
          >
            <Logo className="h-9 sm:h-10" />
          </Link>

          {/* Centred pill nav */}
          <nav
            className={`hidden items-center gap-0.5 rounded-full border p-1 transition-all duration-300 lg:flex ${scrolled
              ? "border-border bg-background/80 shadow-[var(--shadow-card)] backdrop-blur-xl"
              : "border-transparent bg-transparent"
              }`}
          >
            {NAV_LINKS.map((link) => (
              <Link
                key={link.name}
                href={link.href}
                className="rounded-full px-3 py-2 text-[12.5px] font-medium text-muted-foreground transition-colors duration-200 hover:bg-surface-2 hover:text-foreground"
              >
                {link.name}
              </Link>
            ))}

            <Dropdown.Root>
              <Dropdown.Trigger className="inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-2 text-[12.5px] font-medium text-muted-foreground transition-colors duration-200 hover:bg-surface-2 hover:text-foreground data-[popup-open]:bg-surface-2 data-[popup-open]:text-foreground">
                New
                <ChevronDown size={13} />
              </Dropdown.Trigger>
              <Dropdown.Portal>
                <Dropdown.Positioner sideOffset={10} align="end" className="z-[60]">
                  <Dropdown.Popup className="min-w-44 rounded-2xl border border-border bg-background p-1.5 shadow-[var(--shadow-card)]">
                    {newLinks.map((link) => (
                      <Dropdown.LinkItem
                        key={link.href}
                        closeOnClick
                        render={link.page ? <a href={link.href} /> : <Link href={link.href} />}
                        className="block rounded-xl px-3 py-2 text-[12.5px] font-medium text-muted-foreground outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-foreground"
                      >
                        {link.name}
                      </Dropdown.LinkItem>
                    ))}
                    {AUTH_ENABLED && signedIn && (
                      <>
                        <Dropdown.Separator className="my-1 h-px bg-border" />
                        <Dropdown.Item
                          closeOnClick
                          onClick={() => void handleSignOut()}
                          className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-left text-[12.5px] font-medium text-muted-foreground outline-none data-[highlighted]:bg-surface-2 data-[highlighted]:text-foreground"
                        >
                          <LogOut size={13} />
                          Sign out
                        </Dropdown.Item>
                      </>
                    )}
                  </Dropdown.Popup>
                </Dropdown.Positioner>
              </Dropdown.Portal>
            </Dropdown.Root>
          </nav>

          {/* Actions */}
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle />

            {/* Appears once Google sign-in is configured for this build */}
            {AUTH_ENABLED && (
              <Link
                href={signedIn ? "/app/profile" : "/login"}
                aria-label={signedIn ? "My profile" : "Sign in"}
                title={signedIn ? "My profile" : "Sign in"}
                className={`grid size-10 place-items-center rounded-full border backdrop-blur-xl transition-colors ${
                  signedIn
                    ? "border-brand/50 bg-brand-soft text-brand hover:border-brand"
                    : "border-border bg-background/70 text-muted-foreground hover:border-border-strong hover:text-foreground"
                }`}
              >
                <UserRound size={16} />
              </Link>
            )}

            {/* Hidden at lg: the pill nav needs the room there, and already links to Join Us */}
            <Link href="/#join" className="hidden md:inline-flex lg:hidden xl:inline-flex">
              <span className="u-btn u-btn-primary h-10 px-5 text-[12.5px]">
                Join community
                <ArrowUpRight size={15} />
              </span>
            </Link>

            <button
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              className="grid size-10 place-items-center rounded-full border border-border bg-background/70 text-foreground backdrop-blur-xl transition-colors hover:border-border-strong lg:hidden"
            >
              {mobileOpen ? <X size={17} /> : <Menu size={17} />}
            </button>
          </div>
        </motion.div>
      </header >

      {/* Mobile drawer */}
      <AnimatePresence>
        {
          mobileOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="fixed inset-0 z-40 bg-background lg:hidden"
            >
              <div className="mt-24 flex h-[calc(100%-6rem)] flex-col justify-between overflow-y-auto px-6 pb-10 pt-4">
                <nav className="flex flex-col">
                  {NAV_LINKS.map((link, i) => (
                    <motion.div
                      key={link.name}
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04 + i * 0.035, duration: 0.4 }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-baseline justify-between border-b border-border py-4"
                      >
                        <span className="u-display text-[7vw] leading-none sm:text-3xl flex items-center gap-2.5">
                          {link.name}
                        </span>
                        <span className="u-label-sm text-muted-foreground">
                          {String(i + 1).padStart(2, "0")}
                        </span>
                      </Link>
                    </motion.div>
                  ))}

                  <details className="group border-b border-border py-4">
                    <summary className="flex cursor-pointer list-none items-center justify-between">
                      <span className="u-display text-[7vw] leading-none sm:text-3xl">New</span>
                      <ChevronDown size={18} className="text-muted-foreground transition-transform group-open:rotate-180" />
                    </summary>
                    <div className="mt-3 flex flex-col">
                      {newLinks.map((link) => {
                        const Tag = link.page ? "a" : Link;
                        return (
                          <Tag
                            key={link.href}
                            href={link.href}
                            onClick={() => setMobileOpen(false)}
                            className="py-2.5 text-sm font-medium text-muted-foreground"
                          >
                            {link.name}
                          </Tag>
                        );
                      })}
                      {AUTH_ENABLED && signedIn && (
                        <button
                          type="button"
                          onClick={() => void handleSignOut()}
                          className="mt-1 inline-flex items-center gap-2 py-2.5 text-left text-sm font-medium text-muted-foreground"
                        >
                          <LogOut size={14} />
                          Sign out
                        </button>
                      )}
                    </div>
                  </details>
                </nav>

                <Link href="/#join" onClick={() => setMobileOpen(false)} className="mt-8">
                  <span className="u-btn u-btn-primary w-full">
                    Join community <ArrowUpRight size={16} />
                  </span>
                </Link>
              </div>
            </motion.div>
          )
        }
      </AnimatePresence >
    </>
  );
}
