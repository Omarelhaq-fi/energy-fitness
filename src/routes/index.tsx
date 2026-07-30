import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Clock, Dumbbell, MapPin, ShieldCheck, Sparkles, Users } from "lucide-react";

import heroImg from "@/assets/hero-gym.jpg";
import train1 from "@/assets/train-1.jpg";
import train2 from "@/assets/train-2.jpg";
import { EnergyLogo } from "@/components/energy-logo";
import { BRAND, DAYS_AR } from "@/lib/brand";
import { getClasses, getSiteData } from "@/lib/energy.functions";
import type { ClassCard, SiteContent, Trainer } from "@/lib/types";

export const Route = createFileRoute("/")({
  loader: async () => ({
    ...(await getSiteData()),
    classes: await getClasses({ data: {} }),
  }),
  head: () => ({
    meta: [
      { title: "إنرچي فيتنس سنتر كفر الشيخ | جيم مفتوح ٢٤ ساعة" },
      {
        name: "description",
        content:
          "إنرچي فيتنس سنتر — جيم كفر الشيخ بفرعين، تدريب احترافي، مواعيد رجال وسيدات منفصلة، وحجز تمارين أونلاين في ثواني.",
      },
      { property: "og:title", content: "إنرچي فيتنس سنتر كفر الشيخ" },
      {
        property: "og:description",
        content: "قوّتك بتتبني بالعِلم — احجز حصتك أونلاين في إنرچي فيتنس سنتر.",
      },
    ],
  }),
  component: HomePage,
});

const FEATURES = [
  {
    icon: Dumbbell,
    title: "أجهزة احترافية",
    body: "منطقة حديد وكارديو وفنكشنال كاملة بأحدث الأجهزة والصيانة الدورية.",
  },
  {
    icon: Users,
    title: "كباتن متخصصين",
    body: "متابعة فردية وبرامج تدريب وتغذية مبنية على حالتك ومستواك.",
  },
  {
    icon: ShieldCheck,
    title: "مواعيد منفصلة",
    body: "أوقات مخصصة للرجال وأوقات مخصصة للسيدات بخصوصية كاملة.",
  },
  {
    icon: Sparkles,
    title: "حجز أونلاين",
    body: "اختار الكلاس اللي يناسبك واشترك فيه أونلاين — من غير طوابير.",
  },
];

function HomePage() {
  const { content, trainers, classes } = Route.useLoaderData() as {
    content: SiteContent | null;
    trainers: Trainer[];
    classes: ClassCard[];
  };


  const menHours = content?.menHours ?? BRAND.menHours;
  const womenHours = content?.womenHours ?? BRAND.womenHours;
  const branches = content?.branches?.length ? content.branches : [...BRAND.branches];
  const phones = content?.phones?.length ? content.phones : [...BRAND.phones];

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate overflow-hidden">
        <img
          src={heroImg}
          alt="صالة تدريب إنرچي فيتنس سنتر"
          className="absolute inset-0 -z-20 size-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-l from-background via-background/90 to-background/60" />
        <div className="grid-noise absolute inset-0 -z-10 opacity-40" />

        <div className="mx-auto max-w-7xl px-4 py-24 md:px-6 md:py-36">
          <h1 className="max-w-3xl font-display text-4xl leading-[1.15] font-black text-foreground sm:text-6xl md:text-7xl">

            {content?.heroTitle ?? "طاقتك مالهاش سقف"}
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
            {content?.heroSubtitle ??
              "إنرچي فيتنس سنتر في كفر الشيخ — أجهزة احترافية، كباتن متخصصين، ومواعيد مرنة على مدار ٢٤ ساعة."}
          </p>

          <div className="mt-10 flex flex-wrap gap-3">
            <Link
              to="/classes"
              className="group inline-flex items-center gap-2 bg-primary px-7 py-4 text-sm font-black text-primary-foreground transition-transform hover:-translate-y-0.5"
            >
              احجز كلاسك دلوقتي
              <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
            </Link>
            <a
              href={`tel:${phones[0]}`}
              className="inline-flex items-center gap-2 border border-border bg-background/60 px-7 py-4 text-sm font-black text-foreground backdrop-blur transition-colors hover:border-primary hover:text-primary"
            >
              كلّمنا
            </a>
          </div>

          <dl className="mt-16 grid max-w-2xl grid-cols-3 gap-px border border-border bg-border">
            {[
              { k: "٢٤", v: "ساعة يوميًا" },
              { k: "٢", v: "فرع في كفر الشيخ" },
              { k: "+٥٠", v: "تمرين أسبوعيًا" },
            ].map((s) => (
              <div key={s.v} className="bg-background px-4 py-6 text-center">
                <dt className="font-display text-3xl font-black text-primary">{s.k}</dt>
                <dd className="mt-1 text-xs text-muted-foreground">{s.v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Features */}
      <section className="border-y border-border bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-20 md:px-6">
          <h2 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
            ليه إنرچي؟
          </h2>
          <div className="mt-10 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-4">
            {FEATURES.map((f) => (
              <div key={f.title} className="group bg-surface p-7 transition-colors hover:bg-card">
                <f.icon className="size-8 text-primary" />
                <h3 className="mt-5 text-lg font-black text-foreground">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{f.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Hours */}
      <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <h2 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
              مفتوح ٢٤ ساعة
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground">
              {content?.about ??
                "بنوفر أوقات منفصلة للرجال والسيدات عشان تتمرن في راحتك. الجيم شغال طول اليوم بكباتن متواجدين."}
            </p>

            <div className="mt-8 grid gap-px bg-border sm:grid-cols-2">
              <div className="bg-card p-6">
                <Clock className="size-6 text-primary" />
                <h3 className="mt-4 text-base font-black">مواعيد الرجال</h3>
                <p className="mt-1 text-sm text-muted-foreground">{menHours}</p>
              </div>
              <div className="bg-card p-6">
                <Clock className="size-6 text-primary" />
                <h3 className="mt-4 text-base font-black">مواعيد السيدات</h3>
                <p className="mt-1 text-sm text-muted-foreground">{womenHours}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <img
              src={train1}
              alt="تمرين حديد في إنرچي فيتنس سنتر"
              loading="lazy"
              className="h-64 w-full object-cover md:h-80"
            />
            <img
              src={train2}
              alt="تمرين كارديو في إنرچي فيتنس سنتر"
              loading="lazy"
              className="mt-8 h-64 w-full object-cover md:h-80"
            />
          </div>
        </div>
      </section>

      {/* Trainers */}
      {trainers.length > 0 ? (
        <section className="border-y border-border bg-surface">
          <div className="mx-auto max-w-7xl px-4 py-20 md:px-6">
            <h2 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
              الكباتن
            </h2>
            <div className="mt-10 grid gap-px bg-border sm:grid-cols-2 lg:grid-cols-3">
              {trainers.map((t) => (
                <div key={t.id} className="bg-surface p-7">
                  <h3 className="text-lg font-black text-foreground">{t.name}</h3>
                  <p className="mt-1 text-sm font-bold text-primary">{t.specialty}</p>
                  {t.bio ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t.bio}</p>
                  ) : null}
                  {t.price > 0 ? (
                    <p className="mt-4 text-sm font-black text-foreground">
                      {t.price} جنيه / شهر
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* Class pricing */}
      {classes.length > 0 ? (
        <section className="mx-auto max-w-7xl px-4 py-20 md:px-6">
          <h2 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
            الاشتراكات
          </h2>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground">
            كل كلاس ليه اشتراك شهري لوحده — تختار الكلاس وتدفع اشتراكه بس.
          </p>
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {classes.map((c) => (
              <div key={c.id} className="flex flex-col border border-border bg-card p-7">
                <h3 className="text-lg font-black">{c.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">كابتن {c.trainer}</p>
                <p className="mt-4 font-display text-4xl font-black text-primary">
                  {c.monthlyPrice}
                  <span className="ms-2 text-sm font-bold text-muted-foreground">جنيه / شهر</span>
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.sessionsPerMonth} حصة في الشهر · {c.durationMin} دقيقة للحصة
                </p>
                <div className="mt-5 flex flex-1 flex-wrap gap-1.5">
                  {c.days.map((d: number) => (
                    <span
                      key={d}
                      className="h-fit border border-border px-2 py-0.5 text-[0.7rem] font-bold text-muted-foreground"
                    >
                      {DAYS_AR[d]}
                    </span>
                  ))}
                </div>
                <Link
                  to="/classes/$classId"
                  params={{ classId: c.id }}
                  className="mt-6 bg-primary px-5 py-3 text-center text-sm font-black text-primary-foreground"
                >
                  اشترك دلوقتي
                </Link>
              </div>
            ))}
          </div>
        </section>
      ) : null}


      {/* Branches CTA */}
      <section className="border-t border-border bg-surface">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 md:grid-cols-2 md:px-6">
          <div>
            <EnergyLogo size={64} showText={false} />
            <h2 className="mt-6 font-display text-3xl font-black md:text-4xl">
              زورنا في أقرب فرع
            </h2>
            <ul className="mt-6 space-y-4">
              {branches.map((b) => (
                <li key={b} className="flex gap-3 border-s-2 border-primary ps-4 text-sm">
                  <MapPin className="mt-0.5 size-4 shrink-0 text-primary" />
                  <span className="text-muted-foreground">{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col justify-center border border-border bg-card p-8">
            <h3 className="text-xl font-black">جاهز تبدأ؟</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              اعمل حساب واحجز أول تمرين ليك في أقل من دقيقة.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                to="/auth"
                className="bg-primary px-6 py-3 text-sm font-black text-primary-foreground"
              >
                إنشاء حساب
              </Link>
              <Link
                to="/classes"
                className="border border-border px-6 py-3 text-sm font-black text-foreground transition-colors hover:border-primary hover:text-primary"
              >
                شوف الكلاسات
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
