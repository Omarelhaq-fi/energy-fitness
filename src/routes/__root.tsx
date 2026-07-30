import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";
import { Toaster } from "sonner";

import appCss from "../styles.css?url";
import { reportEnergyError } from "../lib/error-reporting";
import { AuthProvider } from "../hooks/use-auth";
import { SiteHeader } from "../components/site-header";
import { SiteFooter } from "../components/site-footer";
import { DemoBadge } from "../components/demo-badge";


function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="font-display text-7xl font-black text-primary">٤٠٤</h1>
        <h2 className="mt-4 text-xl font-black text-foreground">الصفحة مش موجودة</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          الرابط اللي بتدور عليه اتغيّر أو مش موجود.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-sm bg-primary px-5 py-2.5 text-sm font-black text-primary-foreground"
          >
            الرجوع للرئيسية
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportEnergyError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-black text-foreground">الصفحة مقدرتش تفتح</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          حصلت مشكلة عندنا. جرّب تحديث الصفحة أو ارجع للرئيسية.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-sm bg-primary px-5 py-2.5 text-sm font-black text-primary-foreground"
          >
            حاول تاني
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-sm border border-border px-5 py-2.5 text-sm font-bold text-foreground"
          >
            الرئيسية
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "إنرچي فيتنس سنتر | جيم كفر الشيخ" },
      {
        name: "description",
        content: "إنرچي فيتنس سنتر كفر الشيخ — تدريب احترافي وحجز تمارين أونلاين، مفتوح ٢٤ ساعة.",
      },
      { name: "theme-color", content: "#0F0F0F" },
      { property: "og:type", content: "website" },
      { property: "og:site_name", content: "Energy Fitness Center" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Cairo:wght@400;700;900&family=Tajawal:wght@400;500;700;800&display=swap",
      },
      { rel: "icon", type: "image/png", href: "/favicon.png" },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <HeadContent />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <div className="flex min-h-screen flex-col">
          <SiteHeader />
          {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
          <main className="flex-1">
            <Outlet />
          </main>
          <SiteFooter />
        </div>
        <DemoBadge />
        <Toaster
          position="bottom-center"
          theme="dark"
          dir="rtl"
          offset={72}
          toastOptions={{
            classNames: {
              toast:
                "!rounded-sm !border !border-primary/40 !bg-surface !text-foreground !shadow-lg !font-bold",
              title: "!text-foreground !font-black",
              description: "!text-muted-foreground",
              icon: "!text-primary",
              actionButton: "!bg-primary !text-primary-foreground",
              cancelButton: "!bg-muted !text-muted-foreground",
              error: "!border-destructive/60 !text-foreground",
              success: "!border-primary/60 !text-foreground",
            },
          }}
        />


      </AuthProvider>
    </QueryClientProvider>
  );
}
