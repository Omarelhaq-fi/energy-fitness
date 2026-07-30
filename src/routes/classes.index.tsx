import * as React from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Clock, Loader2, Users } from "lucide-react";

import { useAuth } from "@/hooks/use-auth";
import { DAYS_AR, GENDER_AR, formatTimeAr } from "@/lib/brand";
import { getClasses } from "@/lib/energy.functions";
import { formatDateAr } from "@/lib/week";

export const Route = createFileRoute("/classes/")({
  head: () => ({
    meta: [
      { title: "الكلاسات | إنرچي فيتنس سنتر" },
      {
        name: "description",
        content:
          "كل كلاسات إنرچي فيتنس سنتر كفر الشيخ — كروس فيت، بوكس، بادي شيب ويوجا. اشترك في الكلاس اللي يناسبك بالشهر.",
      },
      { property: "og:title", content: "كلاسات إنرچي فيتنس سنتر" },
      { property: "og:description", content: "اختار كلاسك واشترك فيه بالشهر أونلاين." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassesPage,
});

export function useIdToken() {
  const { getToken } = useAuth();
  const [token, setToken] = React.useState<string | undefined>(undefined);
  React.useEffect(() => {
    let cancelled = false;
    getToken().then((t) => {
      if (!cancelled) setToken(t ?? undefined);
    });
    return () => {
      cancelled = true;
    };
  }, [getToken]);
  return token;
}

function ClassesPage() {
  const token = useIdToken();
  const classesQuery = useQuery({
    queryKey: ["classes", token ? "me" : "guest"],
    queryFn: () => getClasses({ data: { idToken: token } }),
  });

  const classes = classesQuery.data ?? [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
      <h1 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">الكلاسات</h1>
      <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
        كل كلاس ليه اشتراك لوحده بالشهر ومواعيد ثابتة في الأسبوع. افتح الكلاس تشوف تفاصيله ومواعيده
        وتشترك فيه على طول.
      </p>

      {classesQuery.isPending ? (
        <div className="flex justify-center py-24">
          <Loader2 className="size-8 animate-spin text-primary" />
        </div>
      ) : classes.length === 0 ? (
        <p className="mt-12 border border-border bg-card p-10 text-center text-sm text-muted-foreground">
          مفيش كلاسات متاحة دلوقتي.
        </p>
      ) : (
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((c) => (
            <Link
              key={c.id}
              to="/classes/$classId"
              params={{ classId: c.id }}
              className={`group flex flex-col border p-6 transition-colors ${
                c.myEndISO
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card hover:border-primary/60"
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl font-black text-foreground">{c.name}</h2>
                <span className="shrink-0 border border-border px-2 py-0.5 text-[0.65rem] font-bold text-muted-foreground">
                  {GENDER_AR[c.gender]}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{c.trainer}</p>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {c.days.map((d) => (
                  <span
                    key={d}
                    className="border border-primary/40 px-2 py-0.5 text-[0.7rem] font-bold text-primary"
                  >
                    {DAYS_AR[d]}
                  </span>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Clock className="size-3.5 text-primary" />
                  {formatTimeAr(c.time)} · {c.durationMin} د
                </span>
                <span className="flex items-center gap-1">
                  <CalendarDays className="size-3.5 text-primary" />
                  {c.sessionsPerMonth} حصة / شهر
                </span>
                <span className="flex items-center gap-1">
                  <Users className="size-3.5 text-primary" />
                  {c.spotsLeft > 0 ? `${c.spotsLeft} مكان` : "كامل العدد"}
                </span>
              </div>

              <div className="mt-6 flex items-end justify-between border-t border-border pt-4">
                <p className="font-display text-2xl font-black text-primary">
                  {c.monthlyPrice}
                  <span className="ms-1 text-xs font-bold text-muted-foreground">جنيه / شهر</span>
                </p>
                <span className="inline-flex items-center gap-1 text-xs font-black text-foreground transition-colors group-hover:text-primary">
                  {c.myEndISO ? "مشترك ✓" : "التفاصيل والحجز"}
                  <ArrowLeft className="size-3.5" />
                </span>
              </div>

              {c.myEndISO ? (
                <p className="mt-2 text-[0.7rem] font-bold text-primary">
                  اشتراكك ساري لحد {formatDateAr(c.myEndISO)}
                </p>
              ) : null}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
