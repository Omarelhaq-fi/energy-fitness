import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { signOut } from "firebase/auth";
import { CalendarDays, Clock, Dumbbell, LogOut, Loader2, ShieldCheck } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { DAYS_AR, formatTimeAr } from "@/lib/brand";
import { getDashboard } from "@/lib/energy.functions";
import { getFirebaseAuth } from "@/lib/firebase/client";
import { cairoToday, formatDateAr } from "@/lib/week";

export const Route = createFileRoute("/dashboard")({
  head: () => ({
    meta: [
      { title: "حسابي | إنرچي فيتنس سنتر" },
      {
        name: "description",
        content: "لوحة العضو في إنرچي فيتنس سنتر — الكلاسات اللي مشترك فيها ومواعيدها وتاريخ انتهاء كل اشتراك.",
      },
      { property: "og:title", content: "حسابي | إنرچي فيتنس سنتر" },
      { property: "og:description", content: "تابع اشتراكاتك في كلاسات إنرچي فيتنس سنتر." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function daysLeft(endISO: string) {
  const today = cairoToday();
  const diff = Math.round(
    (Date.parse(`${endISO}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86400000,
  );
  return Math.max(0, diff);
}

function DashboardPage() {
  const { user, loading, getToken } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const dashboard = useQuery({
    queryKey: ["dashboard", user?.uid],
    enabled: Boolean(user),
    queryFn: async () => {
      const idToken = await getToken();
      if (!idToken) throw new Error("مش مسجّل دخول");
      return getDashboard({ data: { idToken } });
    },
  });

  if (loading || (user && dashboard.isPending)) {
    return (
      <div className="flex justify-center py-32">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) return null;

  const data = dashboard.data;
  const member = data?.member;
  const subs = data?.subscriptions ?? [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
            أهلاً {member?.name ?? user.displayName ?? "بيك"}
          </h1>
          <p className="mt-3 text-sm text-muted-foreground">{member?.phone ?? ""}</p>
        </div>
        <div className="flex gap-2">
          {data?.isAdmin ? (
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 border border-primary px-4 py-2.5 text-sm font-black text-primary"
            >
              <ShieldCheck className="size-4" />
              لوحة الإدارة
            </Link>
          ) : null}
          <button
            type="button"
            onClick={async () => {
              await signOut(getFirebaseAuth());
              navigate({ to: "/" });
            }}
            className="inline-flex items-center gap-2 border border-border px-4 py-2.5 text-sm font-bold text-muted-foreground transition-colors hover:border-destructive hover:text-destructive"
          >
            <LogOut className="size-4" />
            خروج
          </button>
        </div>
      </div>

      {member?.active === false ? (
        <p className="mt-8 border border-destructive/40 bg-destructive/10 p-4 text-sm">
          العضوية موقوفة حاليًا — كلّم الاستقبال.
        </p>
      ) : null}

      <section className="mt-12">
        <h2 className="slash-accent ps-4 font-display text-2xl font-black">اشتراكاتي</h2>
        {subs.length ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {subs.map((s) => (
              <article key={s.id} className="border border-primary/40 bg-card p-6">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="font-display text-xl font-black text-foreground">
                      {s.className}
                    </h3>
                    <p className="mt-1 text-xs text-muted-foreground">{s.trainer}</p>
                  </div>
                  <span className="shrink-0 border border-primary px-2 py-0.5 text-[0.65rem] font-black text-primary">
                    ساري
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap gap-1.5">
                  {s.days.map((d) => (
                    <span
                      key={d}
                      className="border border-border px-2 py-0.5 text-[0.7rem] font-bold text-muted-foreground"
                    >
                      {DAYS_AR[d]}
                    </span>
                  ))}
                </div>

                <div className="mt-4 space-y-1.5 text-sm text-muted-foreground">
                  <p className="flex items-center gap-2">
                    <Clock className="size-4 text-primary" />
                    {formatTimeAr(s.time)} · {s.durationMin} دقيقة
                  </p>
                  <p className="flex items-center gap-2">
                    <CalendarDays className="size-4 text-primary" />
                    ينتهي في {formatDateAr(s.endISO)} · فاضل {daysLeft(s.endISO)} يوم
                  </p>
                  <p className="flex items-center gap-2">
                    <Dumbbell className="size-4 text-primary" />
                    {s.sessionsPerMonth} حصة في الشهر
                  </p>
                </div>

                <Link
                  to="/classes/$classId"
                  params={{ classId: s.classId }}
                  className="mt-5 inline-block border border-border px-4 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                >
                  تفاصيل الكلاس
                </Link>
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-6 border border-border bg-card p-8 text-center">
            <p className="text-sm text-muted-foreground">لسه مش مشترك في أي كلاس.</p>
            <Link
              to="/classes"
              className="mt-5 inline-block bg-primary px-6 py-3 text-sm font-black text-primary-foreground"
            >
              اتفرج على الكلاسات
            </Link>
          </div>
        )}
      </section>

      {data?.expired.length ? (
        <section className="mt-14">
          <h2 className="slash-accent ps-4 font-display text-2xl font-black">اشتراكات منتهية</h2>
          <ul className="mt-6 divide-y divide-border border border-border bg-card">
            {data.expired.map((s) => (
              <li key={s.id} className="flex flex-wrap justify-between gap-2 px-5 py-4 text-sm">
                <span className="font-bold text-foreground">{s.className}</span>
                <span className="text-muted-foreground">انتهى في {formatDateAr(s.endISO)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
