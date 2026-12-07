// Layout: the frame shared by every page after login.
//
// - A sidebar on the left with the navigation (wide screens).
// - A top bar with breadcrumbs ("Tenders › Report") and the account menu.
// - On a phone the sidebar is hidden; a menu button in the top bar slides
//   it in over the page, and a tab bar at the bottom holds the main pages,
//   as in a phone app.
import { Bookmark, Building2, ChevronRight, Compass, FileText, Info, LayoutDashboard, Menu, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";

import { getMe, USE_MOCKS } from "../api";
import InstallAppButton from "./InstallAppButton";
import Logo from "./Logo";
import { ThemeToggle } from "./ThemeSwitcher";
import UserMenu from "./UserMenu";

// The pages in the menu. To add a page to the navigation, add a line here.
const LINKS = [
  { to: "/dashboard", label: "Dashboard", Icon: LayoutDashboard, end: true },
  { to: "/discover", label: "Discover", Icon: Compass, end: false },
  { to: "/saved", label: "Saved", Icon: Bookmark, end: false },
  { to: "/tenders", label: "Tenders", Icon: FileText, end: false },
  { to: "/profile", label: "Company profile", Icon: Building2, end: false },
  { to: "/about", label: "About", Icon: Info, end: false },
];

// The tabs at the bottom of a phone screen: the pages used most.
const TABS = LINKS.filter((link) => ["/dashboard", "/discover", "/saved", "/tenders", "/profile"].includes(link.to));
const TAB_LABELS: Record<string, string> = { "/profile": "Profile" };

function BottomTabs() {
  return (
    <nav
      aria-label="Tabs"
      className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-5">
        {TABS.map(({ to, label, Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                "flex flex-col items-center gap-0.5 py-2 text-[0.6875rem] font-medium " +
                (isActive ? "text-accent" : "text-fg-4 hover:text-fg")
              }
            >
              <Icon aria-hidden="true" className="size-5" />
              {TAB_LABELS[to] ?? label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}

// The breadcrumb trail for an address: where the user is, and how they got there.
function breadcrumbs(pathname: string): { label: string; to?: string }[] {
  if (pathname === "/dashboard") return [{ label: "Dashboard" }];
  if (pathname === "/discover") return [{ label: "Discover" }];
  if (pathname === "/saved") return [{ label: "Saved tenders" }];
  if (pathname === "/tenders") return [{ label: "Tenders" }];
  if (/^\/tenders\/\d+\/report$/.test(pathname)) {
    return [{ label: "Tenders", to: "/tenders" }, { label: "Report" }];
  }
  if (pathname === "/profile") return [{ label: "Company profile" }];
  if (pathname === "/about") return [{ label: "About" }];
  return [];
}

function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  return (
    <div className="flex h-full flex-col bg-gradient-to-b from-brand-950 to-brand-900">
      <div className="flex h-14 shrink-0 items-center px-5">
        <Link to="/dashboard" aria-label="TenderSathi dashboard" onClick={onNavigate}>
          <Logo inverted />
        </Link>
      </div>
      <nav aria-label="Main" className="flex-1 px-3 py-4">
        <ul className="space-y-1">
          {LINKS.map(({ to, label, Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                onClick={onNavigate}
                className={({ isActive }) =>
                  "group flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors " +
                  (isActive ? "bg-white/15 text-white" : "text-brand-200/80 hover:bg-white/10 hover:text-white")
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      aria-hidden="true"
                      className={`size-[18px] shrink-0 ${isActive ? "text-brand-300" : "text-brand-300/60 group-hover:text-brand-200"}`}
                    />
                    {label}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <p className="border-t border-white/10 px-5 py-4 text-xs leading-relaxed text-brand-200/70">
        Results are a first check only. Always read the tender document before you submit a bid.
      </p>
    </div>
  );
}

export default function Layout() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [firmName, setFirmName] = useState("");
  const [email, setEmail] = useState("");
  const location = useLocation();

  // Show the firm's name in the account menu. If this fails the space
  // stays empty; the pages report their own errors.
  useEffect(() => {
    getMe()
      .then((user) => {
        setFirmName(user.firm?.name ?? "");
        setEmail(user.email);
      })
      .catch(() => {});
  }, []);

  // Close the phone menu whenever the page changes, or on Escape.
  useEffect(() => setIsMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!isMenuOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setIsMenuOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isMenuOpen]);

  const trail = breadcrumbs(location.pathname);

  return (
    <div className="min-h-screen">
      {/* Sidebar: always shown on wide screens (lg and up). */}
      <aside className="no-print fixed inset-y-0 left-0 hidden w-60 lg:block">
        <Sidebar />
      </aside>

      {/* Sidebar on a phone: slides in over the page when the menu is open. */}
      {isMenuOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden" id="mobile-menu">
          <div className="absolute inset-0 bg-black/40" onClick={() => setIsMenuOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%] shadow-2xl">
            <Sidebar onNavigate={() => setIsMenuOpen(false)} />
            <button
              type="button"
              onClick={() => setIsMenuOpen(false)}
              className="absolute top-3 right-3 rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X aria-hidden="true" className="size-5" />
              <span className="sr-only">Close menu</span>
            </button>
          </aside>
        </div>
      )}

      {/* A pale blue wash behind the pages, like the website. */}
      <div className="min-h-screen bg-gradient-to-b from-brand-50 via-brand-50/40 to-white lg:pl-60 dark:from-transparent dark:via-transparent dark:to-transparent">
        {/* Top bar: breadcrumbs on the left, account menu on the right. */}
        <header className="no-print sticky top-0 z-20 border-b border-brand-100 bg-surface dark:border-line pt-[env(safe-area-inset-top)]">
          <div className="flex h-14 items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button
              type="button"
              className="-ml-1 rounded-md p-2 text-fg-3 hover:bg-surface-subtle lg:hidden"
              aria-controls="mobile-menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen(true)}
            >
              <Menu aria-hidden="true" className="size-5" />
              <span className="sr-only">Open menu</span>
            </button>

            <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
              <ol className="flex items-center gap-1.5 text-sm">
                {trail.map((crumb, index) => (
                  <li key={crumb.label} className="flex min-w-0 items-center gap-1.5">
                    {index > 0 && <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-fg-6" />}
                    {crumb.to ? (
                      <Link to={crumb.to} className="truncate text-fg-4 hover:text-fg">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current="page" className="truncate font-medium text-fg">
                        {crumb.label}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            </nav>

            <InstallAppButton />
            <ThemeToggle />
            <UserMenu firmName={firmName} email={email} />
          </div>
        </header>

        {/* A reminder that nothing here is real data or reaches the backend. */}
        {USE_MOCKS && (
          <p className="no-print border-b border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-2 text-center text-sm text-amber-900 dark:text-amber-200">
            <span className="font-semibold">Demo data.</span> Nothing is saved; the backend is switched off (VITE_USE_MOCKS=true).
          </p>
        )}

        <main
          className={`mx-auto px-4 py-8 pb-28 sm:px-6 lg:px-8 ${location.pathname === "/dashboard" ? "max-w-[96rem] lg:pb-8" : "max-w-6xl lg:pb-8"}`}
        >
          {/* The page for the current address is drawn here. */}
          <Outlet />
        </main>
      </div>

      <BottomTabs />
    </div>
  );
}
