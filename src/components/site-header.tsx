import * as React from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { LogIn, Menu, User2, X } from "lucide-react";

import { EnergyLogo } from "@/components/energy-logo";
import { useAuth } from "@/hooks/use-auth";
import { cn } from "@/lib/utils";

const NAV = [
  { to: "/", label: "الرئيسية" },
  { to: "/classes", label: "الكلاسات" },
  { to: "/dashboard", label: "حسابي" },
] as const;

export function SiteHeader() {
  const [open, setOpen] = React.useState(false);
  const { user } = useAuth();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  React.useEffect(() => {
    setOpen(false);
  }, [pathname]);

  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="mx-auto grid max-w-7xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 py-3 md:px-6">
        <Link to="/" className="min-w-0">
          <EnergyLogo size={38} />
        </Link>

        <div className="flex items-center gap-1">
          <nav className="hidden items-center gap-1 md:flex">
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-sm px-4 py-2 text-sm font-bold text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "text-primary" }}
                activeOptions={{ exact: item.to === "/" }}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <Link
            to={user ? "/dashboard" : "/auth"}
            className="ms-2 hidden items-center gap-2 rounded-sm bg-primary px-5 py-2.5 text-sm font-black text-primary-foreground transition-transform hover:-translate-y-0.5 md:inline-flex"
          >
            {user ? <User2 className="size-4" /> : <LogIn className="size-4" />}
            {user ? "لوحتي" : "دخول الأعضاء"}
          </Link>

          <button
            type="button"
            aria-label="القائمة"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex size-10 items-center justify-center rounded-sm border border-border text-foreground md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <div className={cn("border-t border-border/70 md:hidden", open ? "block" : "hidden")}>
        <nav className="mx-auto flex max-w-7xl flex-col px-4 py-2">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="border-b border-border/50 py-3 text-sm font-bold text-muted-foreground last:border-0"
              activeProps={{ className: "text-primary" }}
              activeOptions={{ exact: item.to === "/" }}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to={user ? "/dashboard" : "/auth"}
            className="my-3 rounded-sm bg-primary px-5 py-3 text-center text-sm font-black text-primary-foreground"
          >
            {user ? "لوحتي" : "دخول الأعضاء"}
          </Link>
        </nav>
      </div>
    </header>
  );
}
