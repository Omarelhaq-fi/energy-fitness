import * as React from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { useAuth } from "@/hooks/use-auth";
import { DAYS_AR, GENDER_AR, formatTimeAr, monthsLabelAr, passesPerMonth } from "@/lib/brand";
import { toArabicError } from "@/lib/error-messages";

import {
  adminCancelSubscription,
  adminDelete,
  adminSaveClass,
  adminSaveContent,
  adminSubscribeMember,
  adminSaveTrainer,
  adminToggleMember,

  getAdminData,
} from "@/lib/energy.functions";
import type { GymClass, Member, SiteContent, Trainer } from "@/lib/types";
import { formatDateAr } from "@/lib/week";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "لوحة الإدارة | إنرچي فيتنس سنتر" },
      { name: "description", content: "لوحة إدارة إنرچي فيتنس سنتر — التمارين والأعضاء والمحتوى." },
      { property: "og:title", content: "لوحة الإدارة | إنرچي فيتنس سنتر" },
      { property: "og:description", content: "إدارة التمارين والأعضاء والاشتراكات." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

const TABS = [
  { id: "classes", label: "الكلاسات" },
  { id: "subs", label: "المشتركين" },
  { id: "members", label: "الأعضاء" },
  
  { id: "trainers", label: "الكباتن" },
  { id: "content", label: "محتوى الموقع" },
] as const;

type TabId = (typeof TABS)[number]["id"];

const inputClass =
  "w-full border border-input bg-background px-3 py-2.5 text-sm text-foreground outline-none focus:border-primary";
const labelClass = "text-xs font-black text-muted-foreground";
const btnPrimary =
  "inline-flex items-center justify-center gap-2 bg-primary px-5 py-2.5 text-sm font-black text-primary-foreground disabled:opacity-60";
const btnGhost =
  "inline-flex items-center gap-2 border border-border px-4 py-2 text-xs font-bold text-muted-foreground transition-colors hover:border-primary hover:text-primary";

function AdminPage() {
  const { user, loading, getToken } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [tab, setTab] = React.useState<TabId>("classes");

  React.useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  const admin = useQuery({
    queryKey: ["admin", user?.uid],
    enabled: Boolean(user),
    retry: false,
    queryFn: async () => {
      const idToken = await getToken();
      if (!idToken) throw new Error("مش مسجّل دخول");
      return getAdminData({ data: { idToken } });
    },
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin"] });

  const withToken = React.useCallback(
    async <T,>(fn: (idToken: string) => Promise<T>) => {
      const idToken = await getToken();
      if (!idToken) throw new Error("مش مسجّل دخول");
      return fn(idToken);
    },
    [getToken],
  );

  if (loading || (user && admin.isPending)) {
    return (
      <div className="flex justify-center py-32">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (admin.isError) {
    return (
      <div className="mx-auto max-w-md px-4 py-32 text-center">
        <h1 className="text-xl font-black">الصفحة دي للإدارة بس</h1>
        <p className="mt-3 text-sm text-muted-foreground">
          حسابك مش مصرّح له بالدخول على لوحة الإدارة.
        </p>
      </div>
    );
  }

  const data = admin.data;
  if (!data) return null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 md:px-6 md:py-16">
      <h1 className="slash-accent ps-4 font-display text-3xl font-black md:text-4xl">
        لوحة الإدارة
      </h1>

      <div className="mt-8 flex flex-wrap gap-px bg-border">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-5 py-3 text-sm font-black transition-colors ${
              tab === t.id
                ? "bg-primary text-primary-foreground"
                : "bg-card text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-10">
        {tab === "classes" ? (
          <ClassesTab classes={data.classes} withToken={withToken} refresh={refresh} />
        ) : null}
        {tab === "subs" ? (
          <SubscriptionsTab
            subscriptions={data.subscriptions}
            classes={data.classes}
            withToken={withToken}
            refresh={refresh}
          />
        ) : null}
        {tab === "members" ? (
          <MembersTab
            members={data.members}
            classes={data.classes}
            subscriptions={data.subscriptions}
            withToken={withToken}
            refresh={refresh}
          />
        ) : null}
        {tab === "trainers" ? (
          <TrainersTab trainers={data.trainers} withToken={withToken} refresh={refresh} />
        ) : null}
        {tab === "content" ? (
          <ContentTab content={data.content} withToken={withToken} refresh={refresh} />
        ) : null}
      </div>
    </div>
  );
}

type WithToken = <T>(fn: (idToken: string) => Promise<T>) => Promise<T>;

type TabProps = { withToken: WithToken; refresh: () => void };

/* --------------------------------- Classes -------------------------------- */

const EMPTY_CLASS = {
  name: "",
  trainer: "",
  days: [0, 2, 3],
  time: "19:00",
  durationMin: 60,
  capacity: 15,
  gender: "all" as "men" | "women" | "all",
  monthlyPrice: 300,
  sessionsPerMonth: 12,
  description: "",
  active: true,
};

type ClassForm = typeof EMPTY_CLASS & { id: string | null };

function ClassesTab({ classes, withToken, refresh }: TabProps & { classes: GymClass[] }) {
  const [editing, setEditing] = React.useState<ClassForm | null>(null);
  const [search, setSearch] = React.useState("");

  const save = useMutation({
    mutationFn: async (form: ClassForm) => {
      if (!form.days.length) throw new Error("اختار يوم على الأقل");
      const { id, ...rest } = form;
      return withToken((idToken) => adminSaveClass({ data: { idToken, id, ...rest } }));
    },
    onSuccess: () => {
      toast.success("اتحفظ");
      setEditing(null);
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  const del = useMutation({
    mutationFn: async (id: string) =>
      withToken((idToken) => adminDelete({ data: { idToken, collection: "classes", id } })),
    onSuccess: () => {
      toast.success("اتمسح");
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  const toForm = (c: GymClass, id: string | null): ClassForm => ({
    id,
    days: c.days?.length ? [...c.days] : [0],
    name: c.name,
    trainer: c.trainer,
    time: c.time,
    durationMin: c.durationMin,
    capacity: c.capacity,
    gender: c.gender,
    monthlyPrice: c.monthlyPrice ?? 0,
    sessionsPerMonth: c.sessionsPerMonth ?? 12,
    description: c.description ?? "",
    active: c.active !== false,
  });

  const q = search.trim();
  const filtered = q ? classes.filter((c) => `${c.name} ${c.trainer}`.includes(q)) : classes;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          className={btnPrimary}
          onClick={() => setEditing({ ...EMPTY_CLASS, id: null })}
        >
          <Plus className="size-4" /> كلاس جديد
        </button>
        <input
          className={`${inputClass} max-w-56`}
          placeholder="دوّر باسم الكلاس أو الكابتن"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <span className="text-xs font-bold text-muted-foreground">{filtered.length} كلاس</span>
      </div>

      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(editing);
          }}
          className="mt-6 grid gap-4 border border-border bg-card p-6 sm:grid-cols-2 lg:grid-cols-3"
        >
          <Field label="اسم الكلاس">
            <input
              className={inputClass}
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
              placeholder="مثال: كروس فيت"
            />
          </Field>
          <Field label="الكابتن">
            <input
              className={inputClass}
              value={editing.trainer}
              onChange={(e) => setEditing({ ...editing, trainer: e.target.value })}
            />
          </Field>
          <Field label="الميعاد">
            <input
              type="time"
              className={inputClass}
              value={editing.time}
              onChange={(e) => setEditing({ ...editing, time: e.target.value })}
            />
          </Field>

          <Field label="أيام الكلاس في الأسبوع" className="sm:col-span-2 lg:col-span-3">
            <div className="flex flex-wrap gap-2">
              {DAYS_AR.map((d, i) => {
                const on = editing.days.includes(i);
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        days: on
                          ? editing.days.filter((x) => x !== i)
                          : [...editing.days, i].sort((a, b) => a - b),
                      })
                    }
                    className={`border px-4 py-2 text-xs font-black transition-colors ${
                      on
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                    }`}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </Field>

          <Field label="المدة (دقيقة)">
            <input
              type="number"
              className={inputClass}
              value={editing.durationMin}
              onChange={(e) => setEditing({ ...editing, durationMin: Number(e.target.value) })}
            />
          </Field>
          <Field label="عدد المشتركين المسموح">
            <input
              type="number"
              className={inputClass}
              value={editing.capacity}
              onChange={(e) => setEditing({ ...editing, capacity: Number(e.target.value) })}
            />
          </Field>
          <Field label="النوع">
            <select
              className={inputClass}
              value={editing.gender}
              onChange={(e) =>
                setEditing({ ...editing, gender: e.target.value as typeof editing.gender })
              }
            >
              <option value="all">الجميع</option>
              <option value="men">رجال</option>
              <option value="women">سيدات</option>
            </select>
          </Field>
          <Field label="سعر الاشتراك (جنيه / شهر)">
            <input
              type="number"
              className={inputClass}
              value={editing.monthlyPrice}
              onChange={(e) => setEditing({ ...editing, monthlyPrice: Number(e.target.value) })}
            />
          </Field>
          <Field label="عدد الحصص في الشهر">
            <input
              type="number"
              className={inputClass}
              value={editing.sessionsPerMonth}
              onChange={(e) => setEditing({ ...editing, sessionsPerMonth: Number(e.target.value) })}
            />
          </Field>
          <Field label="الحالة">
            <select
              className={inputClass}
              value={editing.active ? "1" : "0"}
              onChange={(e) => setEditing({ ...editing, active: e.target.value === "1" })}
            >
              <option value="1">مفعّل</option>
              <option value="0">موقوف</option>
            </select>
          </Field>
          <Field label="الوصف" className="sm:col-span-2 lg:col-span-3">
            <input
              className={inputClass}
              value={editing.description ?? ""}
              onChange={(e) => setEditing({ ...editing, description: e.target.value })}
            />
          </Field>
          <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
            <button type="submit" disabled={save.isPending} className={btnPrimary}>
              {save.isPending ? <Loader2 className="size-4 animate-spin" /> : null} حفظ
            </button>
            <button type="button" className={btnGhost} onClick={() => setEditing(null)}>
              إلغاء
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-8 grid gap-5 lg:grid-cols-2">
        {filtered.length === 0 ? (
          <p className="border border-border bg-card px-4 py-8 text-sm text-muted-foreground">
            مفيش كلاسات لسه — ضيف كلاس جديد.
          </p>
        ) : null}
        {filtered.map((c) => (
          <article key={c.id} className="border border-border bg-card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-black text-foreground">{c.name}</h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  {c.trainer} · {GENDER_AR[c.gender]} · {formatTimeAr(c.time)} · {c.durationMin} دقيقة
                  {c.active === false ? " · موقوف" : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" className={btnGhost} onClick={() => setEditing(toForm(c, c.id))}>
                  تعديل
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => setEditing({ ...toForm(c, null), name: `${c.name} (نسخة)` })}
                  title="نسخ الكلاس"
                >
                  <Copy className="size-3.5" />
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => del.mutate(c.id)}
                  aria-label="مسح"
                >
                  <Trash2 className="size-3.5" />
                </button>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
              {(c.days ?? []).map((d) => (
                <span
                  key={d}
                  className="border border-primary/40 px-2 py-0.5 text-[0.7rem] font-bold text-primary"
                >
                  {DAYS_AR[d]}
                </span>
              ))}
            </div>

            <p className="mt-4 text-xs text-muted-foreground">
              <span className="font-display text-base font-black text-foreground">
                {c.monthlyPrice ?? 0}
              </span>{" "}
              جنيه / شهر · {c.sessionsPerMonth ?? 12} حصة / شهر · {c.capacity} مكان
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}



/* ------------------------------ Subscriptions ----------------------------- */

type AdminSub = {
  uid: string;
  id: string;
  classId: string;
  className: string;
  memberName: string;
  memberPhone: string;
  months: number;
  price: number;
  startISO: string;
  endISO: string;
  expired: boolean;
};

function SubscriptionsTab({
  subscriptions,
  classes,
  withToken,
  refresh,
}: TabProps & { subscriptions: AdminSub[]; classes: GymClass[] }) {
  const [classId, setClassId] = React.useState("all");
  const [onlyActive, setOnlyActive] = React.useState(true);

  const cancel = useMutation({
    mutationFn: async (subId: string) =>
      withToken((idToken) => adminCancelSubscription({ data: { idToken, subId } })),
    onSuccess: () => {
      toast.success("اتلغى الاشتراك");
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  const rows = subscriptions.filter(
    (s) => (classId === "all" || s.classId === classId) && (!onlyActive || !s.expired),
  );

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <select
          className={`${inputClass} max-w-64`}
          value={classId}
          onChange={(e) => setClassId(e.target.value)}
        >
          <option value="all">كل الكلاسات</option>
          {classes.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={btnGhost}
          onClick={() => setOnlyActive((v) => !v)}
        >
          {onlyActive ? "عرض المنتهي كمان" : "الساري بس"}
        </button>
        <span className="text-xs font-bold text-muted-foreground">{rows.length} مشترك</span>
      </div>

      <div className="mt-6 overflow-x-auto border border-border">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="bg-surface text-xs text-muted-foreground">
            <tr>
              {["العضو", "الموبايل", "الكلاس", "المدة", "من", "لحد", "الحالة", ""].map((h) => (
                <th key={h} className="px-4 py-3 text-start font-black">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border bg-card">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-muted-foreground">
                  مفيش اشتراكات
                </td>
              </tr>
            ) : (
              rows.map((s) => (
                <tr key={s.id}>
                  <td className="px-4 py-3 font-bold text-foreground">{s.memberName}</td>
                  <td dir="ltr" className="px-4 py-3 text-start text-muted-foreground">
                    {s.memberPhone}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{s.className}</td>
                  <td className="px-4 py-3 text-muted-foreground">{s.months} شهر</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateAr(s.startISO)}</td>
                  <td className="px-4 py-3 text-muted-foreground">{formatDateAr(s.endISO)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`border px-2 py-0.5 text-[0.65rem] font-black ${
                        s.expired
                          ? "border-border text-muted-foreground"
                          : "border-primary text-primary"
                      }`}
                    >
                      {s.expired ? "منتهي" : "ساري"}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {s.expired ? null : (
                      <button
                        type="button"
                        className={btnGhost}
                        onClick={() => cancel.mutate(s.id)}
                      >
                        إلغاء
                      </button>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}


/* --------------------------------- Members -------------------------------- */

function MembersTab({
  members,
  classes,
  subscriptions,
  withToken,
  refresh,
}: TabProps & { members: Member[]; classes: GymClass[]; subscriptions: AdminSub[] }) {
  const [drafts, setDrafts] = React.useState<Record<string, { classId: string; months: number }>>(
    {},
  );

  const subscribe = useMutation({
    mutationFn: async (input: { memberId: string; classId: string; months: number }) =>
      withToken((idToken) => adminSubscribeMember({ data: { idToken, ...input } })),
    onSuccess: () => {
      toast.success("تم تفعيل اشتراك الكلاس");
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  const toggle = useMutation({
    mutationFn: async (input: { memberId: string; active: boolean }) =>
      withToken((idToken) => adminToggleMember({ data: { idToken, ...input } })),
    onSuccess: () => {
      toast.success("اتحدّثت حالة العضوية");
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  const activeByUid = new Map<string, AdminSub[]>();
  for (const s of subscriptions) {
    if (s.expired) continue;
    activeByUid.set(s.uid, [...(activeByUid.get(s.uid) ?? []), s]);
  }

  return (
    <div className="overflow-x-auto border border-border">
      <table className="w-full min-w-[900px] text-sm">
        <thead className="bg-surface text-xs text-muted-foreground">
          <tr>
            {["العضو", "الموبايل", "الكلاسات المشترك فيها", "تفعيل اشتراك كلاس", "الحالة", ""].map(
              (h) => (
                <th key={h} className="px-4 py-3 text-start font-black">
                  {h}
                </th>
              ),
            )}
          </tr>
        </thead>
        <tbody className="divide-y divide-border bg-card">
          {members.map((m) => {
            const draft = drafts[m.id] ?? { classId: "", months: 1 };
            const mine = activeByUid.get(m.id) ?? [];
            const picked = classes.find((c) => c.id === draft.classId);
            return (
              <tr key={m.id}>
                <td className="px-4 py-3 font-bold text-foreground">{m.name}</td>
                <td dir="ltr" className="px-4 py-3 text-start text-muted-foreground">
                  {m.phone}
                </td>
                <td className="px-4 py-3">
                  {mine.length ? (
                    <div className="flex flex-wrap gap-1.5">
                      {mine.map((s) => (
                        <span
                          key={s.id}
                          className="border border-primary/40 px-2 py-0.5 text-[0.7rem] font-bold text-primary"
                        >
                          {s.className} — لحد {formatDateAr(s.endISO)}
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="text-xs text-muted-foreground">مفيش اشتراكات</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      className={`${inputClass} min-w-44`}
                      value={draft.classId}
                      onChange={(e) =>
                        setDrafts({ ...drafts, [m.id]: { ...draft, classId: e.target.value } })
                      }
                    >
                      <option value="">اختار الكلاس…</option>
                      {classes.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name} — {c.monthlyPrice ?? 0} ج / شهر
                        </option>
                      ))}
                    </select>
                    <select
                      className={`${inputClass} w-24`}
                      value={draft.months}
                      onChange={(e) =>
                        setDrafts({
                          ...drafts,
                          [m.id]: { ...draft, months: Number(e.target.value) },
                        })
                      }
                    >
                      {[1, 2, 3, 6, 12].map((n) => (
                        <option key={n} value={n}>
                          {monthsLabelAr(n * 30)}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      className={btnGhost}
                      disabled={!draft.classId || subscribe.isPending}
                      onClick={() =>
                        subscribe.mutate({
                          memberId: m.id,
                          classId: draft.classId,
                          months: draft.months,
                        })
                      }
                    >
                      تفعيل
                    </button>
                    {picked ? (
                      <span className="text-xs font-black text-primary">
                        {(picked.monthlyPrice ?? 0) * draft.months} جنيه
                      </span>
                    ) : null}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span className={m.active === false ? "text-destructive" : "text-primary"}>
                    {m.active === false ? "موقوف" : "نشط"}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className={btnGhost}
                    disabled={toggle.isPending}
                    onClick={() => toggle.mutate({ memberId: m.id, active: m.active === false })}
                  >
                    {m.active === false ? "تفعيل العضوية" : "إيقاف"}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}



/* -------------------------------- Trainers -------------------------------- */

const EMPTY_TRAINER = { name: "", specialty: "", price: 0, bio: "", order: 1 };

function TrainersTab({ trainers, withToken, refresh }: TabProps & { trainers: Trainer[] }) {
  const [editing, setEditing] = React.useState<
    (typeof EMPTY_TRAINER & { id: string | null }) | null
  >(null);

  const save = useMutation({
    mutationFn: async (form: typeof EMPTY_TRAINER & { id: string | null }) =>
      withToken((idToken) => adminSaveTrainer({ data: { idToken, ...form } })),
    onSuccess: () => {
      toast.success("اتحفظ");
      setEditing(null);
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  const del = useMutation({
    mutationFn: async (id: string) =>
      withToken((idToken) => adminDelete({ data: { idToken, collection: "trainers", id } })),
    onSuccess: () => {
      toast.success("اتمسح");
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  return (
    <div>
      <button
        type="button"
        className={btnPrimary}
        onClick={() => setEditing({ ...EMPTY_TRAINER, id: null })}
      >
        <Plus className="size-4" /> كابتن جديد
      </button>

      {editing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(editing);
          }}
          className="mt-6 grid gap-4 border border-border bg-card p-6 sm:grid-cols-2"
        >
          <Field label="الاسم">
            <input
              className={inputClass}
              value={editing.name}
              onChange={(e) => setEditing({ ...editing, name: e.target.value })}
            />
          </Field>
          <Field label="التخصص">
            <input
              className={inputClass}
              value={editing.specialty}
              onChange={(e) => setEditing({ ...editing, specialty: e.target.value })}
            />
          </Field>
          <Field label="سعر الشهر">
            <input
              type="number"
              className={inputClass}
              value={editing.price}
              onChange={(e) => setEditing({ ...editing, price: Number(e.target.value) })}
            />
          </Field>
          <Field label="الترتيب">
            <input
              type="number"
              className={inputClass}
              value={editing.order}
              onChange={(e) => setEditing({ ...editing, order: Number(e.target.value) })}
            />
          </Field>
          <Field label="نبذة" className="sm:col-span-2">
            <textarea
              rows={3}
              className={inputClass}
              value={editing.bio}
              onChange={(e) => setEditing({ ...editing, bio: e.target.value })}
            />
          </Field>
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={save.isPending} className={btnPrimary}>
              حفظ
            </button>
            <button type="button" className={btnGhost} onClick={() => setEditing(null)}>
              إلغاء
            </button>
          </div>
        </form>
      ) : null}

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        {trainers.map((t) => (
          <div key={t.id} className="border border-border bg-card p-5">
            <h3 className="text-base font-black text-foreground">{t.name}</h3>
            <p className="mt-1 text-sm text-primary">{t.specialty}</p>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className={btnGhost}
                onClick={() =>
                  setEditing({
                    id: t.id,
                    name: t.name,
                    specialty: t.specialty,
                    price: t.price ?? 0,
                    bio: t.bio ?? "",
                    order: t.order ?? 1,
                  })
                }
              >
                تعديل
              </button>
              <button type="button" className={btnGhost} onClick={() => del.mutate(t.id)}>
                <Trash2 className="size-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* --------------------------------- Content -------------------------------- */

function ContentTab({ content, withToken, refresh }: TabProps & { content: SiteContent }) {
  const [form, setForm] = React.useState({
    heroTitle: content.heroTitle,
    heroSubtitle: content.heroSubtitle,
    menHours: content.menHours,
    womenHours: content.womenHours,
    about: content.about ?? "",
    phones: (content.phones ?? []).join("\n"),
    branches: (content.branches ?? []).join("\n"),
  });

  const save = useMutation({
    mutationFn: async () =>
      withToken((idToken) =>
        adminSaveContent({
          data: {
            idToken,
            heroTitle: form.heroTitle,
            heroSubtitle: form.heroSubtitle,
            menHours: form.menHours,
            womenHours: form.womenHours,
            about: form.about,
            phones: form.phones.split("\n").map((p) => p.trim()).filter(Boolean),
            branches: form.branches.split("\n").map((b) => b.trim()).filter(Boolean),
          },
        }),
      ),
    onSuccess: () => {
      toast.success("اتحفظ المحتوى");
      refresh();
    },
    onError: (e: Error) => toast.error(toArabicError(e, "ما قدرناش نكمّل العملية، جرّب تاني")),
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="grid gap-4 border border-border bg-card p-6 sm:grid-cols-2"
    >
      <Field label="عنوان الهيرو">
        <input
          className={inputClass}
          value={form.heroTitle}
          onChange={(e) => setForm({ ...form, heroTitle: e.target.value })}
        />
      </Field>
      <Field label="وصف الهيرو">
        <input
          className={inputClass}
          value={form.heroSubtitle}
          onChange={(e) => setForm({ ...form, heroSubtitle: e.target.value })}
        />
      </Field>
      <Field label="مواعيد الرجال">
        <input
          className={inputClass}
          value={form.menHours}
          onChange={(e) => setForm({ ...form, menHours: e.target.value })}
        />
      </Field>
      <Field label="مواعيد السيدات">
        <input
          className={inputClass}
          value={form.womenHours}
          onChange={(e) => setForm({ ...form, womenHours: e.target.value })}
        />
      </Field>
      <Field label="نبذة عن الجيم" className="sm:col-span-2">
        <textarea
          rows={4}
          className={inputClass}
          value={form.about}
          onChange={(e) => setForm({ ...form, about: e.target.value })}
        />
      </Field>
      <Field label="أرقام التليفون (كل سطر رقم)">
        <textarea
          rows={4}
          dir="ltr"
          className={inputClass}
          value={form.phones}
          onChange={(e) => setForm({ ...form, phones: e.target.value })}
        />
      </Field>
      <Field label="الفروع (كل سطر فرع)">
        <textarea
          rows={4}
          className={inputClass}
          value={form.branches}
          onChange={(e) => setForm({ ...form, branches: e.target.value })}
        />
      </Field>
      <div className="sm:col-span-2">
        <button type="submit" disabled={save.isPending} className={btnPrimary}>
          حفظ المحتوى
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className ?? ""}`}>
      <span className={labelClass}>{label}</span>
      <span className="mt-2 block">{children}</span>
    </label>
  );
}
