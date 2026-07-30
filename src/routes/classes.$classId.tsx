import * as React from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, CalendarDays, Clock, Loader2, Users } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { DAYS_AR, GENDER_AR, formatTimeAr, monthsLabelAr } from "@/lib/brand";
import { toArabicError } from "@/lib/error-messages";

import { cancelMySubscription, getClassDetails, subscribeClass } from "@/lib/energy.functions";
import { formatDateAr } from "@/lib/week";

export const Route = createFileRoute("/classes/$classId")({
  head: () => ({
    meta: [
      { title: "تفاصيل الكلاس | إنرچي فيتنس سنتر" },
      {
        name: "description",
        content: "مواعيد الكلاس وتفاصيله وسعر الاشتراك الشهري في إنرچي فيتنس سنتر كفر الشيخ.",
      },
      { property: "og:title", content: "تفاصيل الكلاس | إنرچي فيتنس سنتر" },
      { property: "og:description", content: "شوف مواعيد الكلاس واشترك فيه بالشهر." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ClassDetailsPage,
});

function ClassDetailsPage() {
  const { classId } = Route.useParams();
  const { user, getToken } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [months, setMonths] = React.useState(1);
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

  const classQuery = useQuery({
    queryKey: ["class", classId, token ? "me" : "guest"],
    queryFn: () => getClassDetails({ data: { classId, idToken: token } }),
  });

  const subscribe = useMutation({
    mutationFn: async () => {
      const idToken = await getToken();
      if (!idToken) throw new Error("مش مسجّل دخول");
      return subscribeClass({ data: { idToken, classId, months } });
    },
    onSuccess: (res) => {
      toast.success(`تم الاشتراك! ساري لحد ${formatDateAr(res.endISO)} 💪`);
      queryClient.invalidateQueries({ queryKey: ["class"] });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error: Error) => toast.error(toArabicError(error, "الاشتراك ما تمّش")),
  });

  const cancel = useMutation({
    mutationFn: async () => {
      const idToken = await getToken();
      if (!idToken) throw new Error("مش مسجّل دخول");
      return cancelMySubscription({ data: { idToken, classId } });
    },
    onSuccess: () => {
      toast.success("تم إلغاء الاشتراك");
      queryClient.invalidateQueries({ queryKey: ["class"] });
      queryClient.invalidateQueries({ queryKey: ["classes"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (error: Error) => toast.error(toArabicError(error, "الإلغاء ما تمّش")),
  });

  if (classQuery.isPending) {
    return (
      <div className="flex justify-center py-32">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  const data = classQuery.data;
  if (!data) {
    return (
      <div className="mx-auto max-w-md px-4 py-32 text-center">
        <h1 className="text-xl font-black">الكلاس ده مش موجود</h1>
        <Link to="/classes" className="mt-6 inline-block text-sm font-black text-primary underline">
          ارجع للكلاسات
        </Link>
      </div>
    );
  }

  const full = data.spotsLeft <= 0 && !data.myEndISO;

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 md:px-6 md:py-16">
      <Link
        to="/classes"
        className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground transition-colors hover:text-primary"
      >
        <ArrowRight className="size-4" />
        كل الكلاسات
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
              {data.name}
            </h1>
            <span className="border border-border px-2 py-0.5 text-xs font-bold text-muted-foreground">
              {GENDER_AR[data.gender]}
            </span>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">مع {data.trainer}</p>
          {data.description ? (
            <p className="mt-6 max-w-2xl leading-relaxed text-muted-foreground">
              {data.description}
            </p>
          ) : null}

          <h2 className="mt-10 font-display text-xl font-black">مواعيد الكلاس</h2>
          <ul className="mt-4 divide-y divide-border border border-border bg-card">
            {data.days.map((d) => (
              <li key={d} className="flex items-center justify-between px-5 py-4">
                <span className="text-sm font-black text-foreground">{DAYS_AR[d]}</span>
                <span className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="size-4 text-primary" />
                  {formatTimeAr(data.time)} · {data.durationMin} دقيقة
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-6 grid gap-px bg-border sm:grid-cols-2">
            <div className="bg-card p-5">
              <CalendarDays className="size-5 text-primary" />
              <p className="mt-3 font-display text-2xl font-black">{data.sessionsPerMonth}</p>
              <p className="text-xs text-muted-foreground">حصة في الشهر</p>
            </div>
            <div className="bg-card p-5">
              <Users className="size-5 text-primary" />
              <p className="mt-3 font-display text-2xl font-black">
                {data.spotsLeft > 0 ? data.spotsLeft : 0}
              </p>
              <p className="text-xs text-muted-foreground">مكان متاح من {data.capacity}</p>
            </div>
          </div>
        </div>

        <aside className="h-fit border border-border bg-card p-6 lg:sticky lg:top-24">
          <p className="font-display text-4xl font-black text-primary">
            {data.monthlyPrice}
            <span className="ms-2 text-sm font-bold text-muted-foreground">جنيه / شهر</span>
          </p>

          {data.myEndISO ? (
            <div className="mt-5 border border-primary/50 bg-primary/10 p-4 text-sm">
              <p className="font-black text-primary">إنت مشترك في الكلاس ده</p>
              <p className="mt-1 text-muted-foreground">
                الاشتراك ساري لحد {formatDateAr(data.myEndISO)}
              </p>
            </div>
          ) : null}

          <div className="mt-6">
            <p className="text-xs font-black text-muted-foreground">مدة الاشتراك</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[1, 2, 3, 6, 12].map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMonths(m)}
                  className={`border px-4 py-2 text-xs font-black transition-colors ${
                    months === m
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                  }`}
                >
                  {monthsLabelAr(m * 30)}
                </button>
              ))}
            </div>
          </div>

          <p className="mt-5 text-sm text-muted-foreground">
            الإجمالي:{" "}
            <span className="font-display text-xl font-black text-foreground">
              {data.monthlyPrice * months} جنيه
            </span>
          </p>

          <button
            type="button"
            disabled={subscribe.isPending || full}
            onClick={() => {
              if (!user) {
                navigate({ to: "/auth" });
                return;
              }
              subscribe.mutate();
            }}
            className="mt-6 w-full bg-primary px-5 py-3.5 text-sm font-black text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:bg-muted disabled:text-muted-foreground"
          >
            {subscribe.isPending
              ? "جاري التسجيل…"
              : full
                ? "كامل العدد"
                : data.myEndISO
                  ? "جدّد الاشتراك"
                  : "اشترك في الكلاس"}
          </button>

          {data.myEndISO ? (
            <button
              type="button"
              disabled={cancel.isPending}
              onClick={() => cancel.mutate()}
              className="mt-3 w-full border border-border px-5 py-2.5 text-xs font-bold text-muted-foreground transition-colors hover:border-destructive hover:text-destructive disabled:opacity-50"
            >
              إلغاء الاشتراك
            </button>
          ) : null}

          <p className="mt-4 text-[0.7rem] leading-relaxed text-muted-foreground">
            الدفع في النادي حاليًا، والاشتراك بيتفعّل على طول. الحصص بتتجدد كل شهر ومش بتتنقل للشهر
            اللي بعده.
          </p>
        </aside>
      </div>
    </div>
  );
}
