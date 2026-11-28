"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  FlaskConical,
  Home,
  Languages,
  MapPin,
  MessageSquareText,
  Settings,
  SunMedium,
  Users,
  UserCheck,
  X,
} from "lucide-react";
import { useSaansathi } from "@/components/providers/saansathi-provider";
import { LocationPicker } from "./location-picker";
import { cn } from "@/lib/utils/cn";

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const {
    hydrated,
    profile,
    strings,
    scenario,
    airContext,
    toast,
    locationModalOpen,
    setLocationModalOpen,
    selectLocation,
    updateProfile,
    setScenario,
  } = useSaansathi();

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    if (locationModalOpen && !wasOpenRef.current) {
      previousFocusRef.current =
        document.activeElement instanceof HTMLElement ? document.activeElement : null;
      wasOpenRef.current = true;
      requestAnimationFrame(() => {
        closeButtonRef.current?.focus();
      });
    } else if (!locationModalOpen && wasOpenRef.current) {
      wasOpenRef.current = false;
      const trigger = previousFocusRef.current;
      previousFocusRef.current = null;
      if (trigger && trigger.isConnected) {
        requestAnimationFrame(() => {
          trigger.focus();
        });
      }
    }
  }, [locationModalOpen]);

  useEffect(() => {
    if (!locationModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setLocationModalOpen(false);
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        ).filter(
          (el) => !el.hasAttribute("disabled") && !el.closest('[aria-hidden="true"]')
        );

        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (!first || !last) return;

        const active = document.activeElement;
        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [locationModalOpen, setLocationModalOpen]);

  const isDemo = scenario !== "live" || Boolean(airContext?.isDemo);

  const primaryNav = [
    { href: "/", label: strings.navToday, icon: SunMedium },
    { href: "/ask", label: strings.navAsk, icon: MessageSquareText },
    { href: "/home-air", label: strings.navHomeAir, icon: Home },
    { href: "/impact", label: strings.navImpact, icon: BarChart3 },
    { href: "/community", label: strings.navCommunity, icon: Users },
  ];

  const secondaryNav = [
    { href: "/family", label: strings.navFamily, icon: UserCheck },
    { href: "/settings", label: strings.navSettings, icon: Settings },
  ];

  return (
    <div className="min-h-dvh bg-[var(--canvas)] text-[var(--ink)]">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Persistent Demo Watermark whenever fixtures are active */}
      {hydrated && isDemo && (
        <div
          role="status"
          aria-live="polite"
          className="border-b-2 border-[var(--demo-border)] bg-[var(--demo-bg)] px-4 py-2 text-[var(--demo-ink)]"
        >
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <div className="flex items-center gap-2 font-semibold">
              <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{strings.demoBannerTitle}</span>
              <span className="hidden font-normal sm:inline">
                {airContext?.demoLabel
                  ? `— ${airContext.demoLabel.replace(/^DEMO DATA — NOT LIVE\s*/i, "")}`
                  : `— ${strings.demoBannerSub}`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setScenario("live")}
              className="min-h-[40px] rounded-lg border border-[var(--demo-border)] bg-white px-3 py-1 text-xs font-semibold text-[var(--demo-ink)] hover:bg-[var(--surface-soft)]"
            >
              Switch to live data
            </button>
          </div>
        </div>
      )}

      <div className="mx-auto flex max-w-6xl flex-col md:flex-row">
        {/* Desktop & Tablet Side Rail */}
        <aside
          aria-label="Primary navigation"
          className="hidden md:sticky md:top-0 md:flex md:h-dvh md:w-56 md:shrink-0 md:flex-col md:justify-between md:border-r md:border-[var(--line)] md:bg-[var(--surface)] md:px-4 md:py-6 lg:w-64"
        >
          <div className="space-y-6">
            <Link href="/" className="flex items-center gap-3 px-2">
              <Image
                src="/brand/saansathi-mark.svg"
                alt="Saansathi logo"
                width={38}
                height={38}
                className="h-9 w-9 rounded-xl"
              />
              <div>
                <p className="text-base font-bold leading-tight text-[var(--ink)]">
                  {strings.appName}
                </p>
                <p className="text-xs text-[var(--ink-muted)]">Clean-air planner</p>
              </div>
            </Link>

            <nav className="space-y-1">
              {[...primaryNav, ...secondaryNav].map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors",
                      active
                        ? "bg-[var(--brand-soft)] font-semibold text-[var(--brand)]"
                        : "text-[var(--ink-muted)] hover:bg-[var(--surface-soft)] hover:text-[var(--ink)]"
                    )}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="space-y-3 border-t border-[var(--line)] pt-4">
            <button
              type="button"
              onClick={() => setLocationModalOpen(true)}
              className="flex min-h-[44px] w-full items-center gap-2 rounded-xl border border-[var(--line)] bg-[var(--canvas)] px-3 py-2 text-left text-xs hover:bg-[var(--surface-soft)]"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[var(--brand)]" aria-hidden="true" />
              <span className="truncate font-semibold text-[var(--ink)]">
                {profile.location?.label ?? "Set location"}
              </span>
            </button>

            <button
              type="button"
              onClick={() =>
                updateProfile(
                  (p) => ({ ...p, language: p.language === "en" ? "hi" : "en" }),
                  profile.language === "en" ? "भाषा: हिन्दी" : "Language: English"
                )
              }
              className="flex min-h-[40px] w-full items-center justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-soft)]"
            >
              <span className="flex items-center gap-2">
                <Languages className="h-4 w-4 text-[var(--brand)]" aria-hidden="true" />
                <span>Language</span>
              </span>
              <span className="rounded bg-[var(--surface-soft)] px-2 py-0.5">
                {profile.language === "hi" ? "हिन्दी" : "EN"}
              </span>
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile Header */}
          <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--surface)]/95 px-4 py-3 backdrop-blur-sm md:hidden">
            <Link href="/" className="flex items-center gap-2.5">
              <Image
                src="/brand/saansathi-mark.svg"
                alt="Saansathi logo"
                width={32}
                height={32}
                className="h-8 w-8 rounded-lg"
              />
              <span className="text-base font-bold text-[var(--ink)]">
                {strings.appName}
              </span>
            </Link>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setLocationModalOpen(true)}
                aria-label="Change location"
                className="inline-flex min-h-[40px] max-w-[140px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--canvas)] px-3 text-xs font-semibold text-[var(--ink)]"
              >
                <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--brand)]" aria-hidden="true" />
                <span className="truncate">
                  {profile.location?.label.split(",")[0] ?? "Location"}
                </span>
              </button>

              <Link
                href="/settings"
                aria-label={strings.navSettings}
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[var(--line)] bg-[var(--canvas)] text-[var(--ink)]"
              >
                <Settings className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </header>

          <main
            id="main-content"
            className="mx-auto w-full max-w-4xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-12 md:pt-8"
          >
            {children}
          </main>
        </div>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-sm md:hidden"
      >
        <ul className="grid grid-cols-5">
          {primaryNav.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium",
                    active
                      ? "font-semibold text-[var(--brand)]"
                      : "text-[var(--ink-muted)]"
                  )}
                >
                  <Icon
                    className={cn("h-5 w-5", active && "text-[var(--brand)]")}
                    aria-hidden="true"
                  />
                  <span className="truncate max-w-full">{item.label}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Location Picker Modal */}
      {locationModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="location-modal-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setLocationModalOpen(false);
            }
          }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#172b29]/45 p-0 sm:items-center sm:p-4"
        >
          <div
            ref={dialogRef}
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-xl sm:rounded-3xl sm:p-6"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2
                id="location-modal-title"
                className="text-lg font-bold text-[var(--ink)]"
              >
                {strings.changeLocation}
              </h2>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setLocationModalOpen(false)}
                aria-label="Close location dialog"
                className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border border-[var(--line)] text-[var(--ink)] hover:bg-[var(--surface-soft)]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <LocationPicker
              currentLocation={profile.location}
              onSelect={(loc) => selectLocation(loc)}
            />
          </div>
        </div>
      )}

      {/* Accessible Toast Notification */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex items-center gap-2 rounded-xl border border-[var(--brand)] bg-[var(--ink)] px-4 py-3 text-sm font-medium text-white shadow-lg md:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#9ce0c4]" aria-hidden="true" />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}
