import { Link, useRouter, useLocation } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/hooks/use-auth";
import { useIsAdmin } from "@/hooks/use-admin";
import { ChevronLeft, LogOut, ShoppingBag, Menu, Home, Flower2, Users, BookOpen, PlusCircle, Feather, User as UserIcon, Settings, HeartHandshake, Info, HandHeart, Stethoscope, LifeBuoy, ShieldCheck, Download, MessageSquare } from "lucide-react";
import logo from "@/assets/logo.png";
import { NotificationBell } from "@/components/site/NotificationBell";
import { FeedbackDialog } from "@/components/site/FeedbackDialog";
import { InstallAppDialog } from "@/components/site/InstallAppDialog";
import { ThemeToggle } from "@/components/site/ThemeProvider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";


export function SiteHeader() {
  const { user, signOut } = useAuth();
  const router = useRouter();
  const { pathname } = useLocation();
  const isHome = pathname === "/";
  const isAdmin = useIsAdmin();
  const queryClient = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [desktopOpen, setDesktopOpen] = useState(false);

  const navItems: { to: string; label: string; icon: any; hash?: string }[] = [
    { to: "/", label: "Home", icon: Home },
    { to: "/", hash: "console", label: "Consolations", icon: HeartHandshake },
    { to: "/garden", label: "Memory Garden", icon: Flower2 },
    { to: "/community", label: "Community", icon: Users },
    { to: "/marketplace", label: "Marketplace", icon: ShoppingBag },
    { to: "/grief-support", label: "Grief Support", icon: LifeBuoy },
    { to: "/adoption", label: "Adoption", icon: HandHeart },
    { to: "/medical", label: "Medical", icon: Stethoscope },
    { to: "/resources", label: "Grief Resources", icon: BookOpen },
    { to: "/about", label: "About", icon: Info },
  ];

  const authItems = user
    ? [
        { to: "/create", label: "Create memorial", icon: PlusCircle },
        { to: "/dashboard", label: "My dashboard", icon: UserIcon },
        { to: "/journal", label: "My journal", icon: HeartHandshake },
        { to: `/u/${user.id}`, label: "Profile", icon: UserIcon },
        { to: "/settings", label: "Settings", icon: Settings },
      ]
    : [];

  const desktopNav: { to: string; label: string; hash?: string }[] = [
    { to: "/", label: "Home" },
    { to: "/", hash: "console", label: "Consolations" },
    { to: "/garden", label: "Garden" },
    { to: "/community", label: "Feed" },
    { to: "/marketplace", label: "Shop" },
  ];

  const handleSignOut = async () => {
    await queryClient.cancelQueries();
    queryClient.clear();
    await signOut();
    await router.navigate({ to: "/", replace: true });
  };

  const isActive = (to: string) =>
    to === "/" ? pathname === "/" : pathname === to || pathname.startsWith(to + "/");

  return (
    <header
      className="platform-header sticky top-0 z-40 border-b border-border bg-background text-foreground"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      {/* Mobile header */}
      <div className="mx-auto flex h-[54px] max-w-md items-center justify-between gap-2 px-5 lg:hidden">
        <div className="flex min-w-0 items-center gap-2">
          {!isHome ? (
            <button
              type="button"
              onClick={() => router.history.back()}
              aria-label="Back"
              className="header-icon -ml-2 flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
          ) : (
            <img src={logo} alt="Rememfur" width={30} height={30} className="header-logo h-[30px] w-[30px]" />
          )}
          <Link to="/" className="brand-wordmark">rememfur</Link>
          <span className="hidden text-[9px] font-bold uppercase tracking-[0.16em] text-primary/75 xs:inline sm:inline">BETA</span>
        </div>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <NotificationBell />

          {user ? (
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="header-icon flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-full px-3 py-1.5 text-xs font-bold text-primary hover:bg-muted"
            >
              Log in
            </Link>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <button
                aria-label="Open menu"
                className="header-icon flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              aria-describedby={undefined}
              className="editorial-sheet flex w-[86vw] max-w-sm flex-col overflow-y-auto overscroll-contain border-l border-border text-foreground"
              style={{
                paddingTop: "calc(env(safe-area-inset-top) + 1.5rem)",
                paddingBottom: "calc(env(safe-area-inset-bottom) + 6rem)",
              }}
            >
              <SheetHeader className="text-left">
                <SheetTitle className="brand-wordmark text-2xl text-foreground">rememfur</SheetTitle>
                <p className="font-hand text-lg text-primary/80">a sanctuary, always open</p>
              </SheetHeader>

              <nav className="mt-6 space-y-1">
                {navItems.map(({ to, label, icon: Icon, hash }) => (
                  <Link
                    key={`${to}${hash ?? ""}`}
                    to={to}
                    hash={hash}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-foreground/80 hover:bg-muted"
                  >
                    <Icon className="h-5 w-5 text-primary" />
                    {label}
                  </Link>
                ))}
              </nav>

              {authItems.length > 0 && (
                <>
                  <div className="my-4 h-px bg-muted" />
                  <nav className="space-y-1">
                    {authItems.map(({ to, label, icon: Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-foreground/80 hover:bg-muted"
                      >
                        <Icon className="h-5 w-5 text-primary" />
                        {label}
                      </Link>
                    ))}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-foreground/80 hover:bg-muted"
                      >
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        Admin · Moderation
                      </Link>
                    )}
                  </nav>
                </>
              )}

              <div className="my-4 h-px bg-muted" />
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => { setMobileOpen(false); window.dispatchEvent(new CustomEvent("rememfur:open-install")); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-base text-foreground/80 hover:bg-muted"
                >
                  <Download className="h-5 w-5 text-primary" />
                  Add Rememfur to your home screen
                </button>
                <FeedbackDialog
                  trigger={
                    <button
                      type="button"
                      className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-base text-foreground/80 hover:bg-muted"
                    >
                      <MessageSquare className="h-5 w-5 text-primary" />
                      Share feedback
                    </button>
                  }
                />
              </div>

              {!user && (
                <div className="mt-4 grid gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center justify-center rounded-full border border-border bg-secondary px-4 py-2.5 text-sm font-medium text-foreground/80 hover:bg-muted"
                  >
                    Log in
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="btn-gold-sm w-full"
                  >
                    Create a free account
                  </Link>
                </div>
              )}

              <div className="mt-6 rounded-2xl bg-secondary p-4 ring-1 ring-border">
                <p className="font-hand text-lg text-foreground/80">
                  "Grief is love with nowhere to go. Here, it has somewhere to go."
                </p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Desktop header */}
      <div className="mx-auto hidden h-16 max-w-[1200px] items-center justify-between gap-2 px-4 lg:flex lg:gap-6 lg:px-8">
        <Link to="/" className="flex shrink-0 items-center gap-2">
          <img src={logo} alt="Rememfur" width={32} height={32} className="header-logo h-8 w-8" />
          <span className="brand-wordmark text-xl">rememfur</span>
          <span className="hidden text-[10px] font-bold uppercase tracking-[0.18em] text-primary/75 lg:inline">BETA</span>
        </Link>

        <nav className="flex min-w-0 items-center gap-0.5 lg:gap-1">
          {desktopNav.map((item) => {
            const active = item.hash ? false : isActive(item.to);
            return (
              <Link
                key={item.label}
                to={item.to}
                hash={item.hash}
                className={`whitespace-nowrap rounded-md px-2 py-1.5 text-[13px] transition lg:px-3.5 lg:text-sm ${
                  active
                    ? "bg-muted text-primary"
                    : "text-foreground/75 hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-1 lg:gap-2">
          <ThemeToggle />
          <Link
            to="/create/memorial"
            className="btn-gold-sm ios-tappable hidden whitespace-nowrap md:inline-flex"
          >
            <Feather className="h-4 w-4" strokeWidth={2} />
            <span className="lg:hidden">Write</span>
            <span className="hidden lg:inline">Write a memorial</span>
          </Link>
          <NotificationBell />
          {user ? (
            <button
              onClick={handleSignOut}
              aria-label="Sign out"
              className="header-icon flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted"
            >
              <LogOut className="h-4 w-4" />
            </button>
          ) : (
            <Link
              to="/login"
              className="rounded-full px-3 py-1.5 text-sm font-bold text-primary hover:bg-muted"
            >
              Log in
            </Link>
          )}
          <Sheet open={desktopOpen} onOpenChange={setDesktopOpen}>
            <SheetTrigger asChild>
              <button
                aria-label="Open menu"
                className="header-icon flex h-9 w-9 items-center justify-center rounded-full text-foreground hover:bg-muted"
              >
                <Menu className="h-5 w-5" />
              </button>
            </SheetTrigger>
            <SheetContent
              side="right"
              aria-describedby={undefined}
              className="editorial-sheet flex w-[380px] max-w-sm flex-col overflow-y-auto overscroll-contain border-l border-border text-foreground"
              style={{ paddingTop: "1.5rem", paddingBottom: "2rem" }}
            >
              <SheetHeader className="text-left">
                <SheetTitle className="brand-wordmark text-2xl text-foreground">rememfur</SheetTitle>
                <p className="font-hand text-lg text-primary/80">a sanctuary, always open</p>
              </SheetHeader>
              <nav className="mt-6 space-y-1">
                {navItems.map(({ to, label, icon: Icon, hash }) => (
                  <Link
                    key={`${to}${hash ?? ""}`}
                    to={to}
                    hash={hash}
                    onClick={() => setDesktopOpen(false)}
                    className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-foreground/80 hover:bg-muted"
                  >
                    <Icon className="h-5 w-5 text-primary" />
                    {label}
                  </Link>
                ))}
              </nav>
              {authItems.length > 0 && (
                <>
                  <div className="my-4 h-px bg-muted" />
                  <nav className="space-y-1">
                    {authItems.map(({ to, label, icon: Icon }) => (
                      <Link
                        key={to}
                        to={to}
                        onClick={() => setDesktopOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-foreground/80 hover:bg-muted"
                      >
                        <Icon className="h-5 w-5 text-primary" />
                        {label}
                      </Link>
                    ))}
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setDesktopOpen(false)}
                        className="flex items-center gap-3 rounded-xl px-3 py-3 text-base text-foreground/80 hover:bg-muted"
                      >
                        <ShieldCheck className="h-5 w-5 text-primary" />
                        Admin · Moderation
                      </Link>
                    )}
                  </nav>
                </>
              )}
              <div className="my-4 h-px bg-muted" />
              <div className="space-y-1">
                <button
                  type="button"
                  onClick={() => { setDesktopOpen(false); window.dispatchEvent(new CustomEvent("rememfur:open-install")); }}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-base text-foreground/80 hover:bg-muted"
                >
                  <Download className="h-5 w-5 text-primary" />
                  Add Rememfur to your home screen
                </button>
                <FeedbackDialog
                  trigger={
                    <button type="button" className="flex w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-base text-foreground/80 hover:bg-muted">
                      <MessageSquare className="h-5 w-5 text-primary" />
                      Share feedback
                    </button>
                  }
                />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
