import {
  fsBeginTransaction,
  fsCommit,
  fsCreate,
  fsDelete,
  fsGet,
  fsGetInTransaction,
  fsList,
  fsQuery,
  fsRollback,
  fsSet,
  verifyIdToken,
  type AuthUser,
} from "./firebase/admin.server";
import { normalizePhone } from "./brand";
import type {
  ClassCard,
  ClassSubscription,
  GymClass,
  Member,
  Plan,
  SiteContent,
  Trainer,
} from "./types";
import { addDays, cairoToday } from "./week";

/* --------------------------------- Guards -------------------------------- */

export async function requireUser(idToken: string): Promise<AuthUser> {
  if (!idToken) throw new Error("لازم تسجل دخول الأول");
  return verifyIdToken(idToken);
}

export async function isAdminUid(uid: string, phone: string | null): Promise<boolean> {
  const role = await fsGet("roles", uid);
  if (role && role.admin === true) return true;
  const allow = (process.env.ADMIN_PHONES ?? "")
    .split(",")
    .map((p) => normalizePhone(p.trim()))
    .filter(Boolean);
  if (phone && allow.includes(normalizePhone(phone))) {
    await fsSet("roles", uid, { admin: true });
    return true;
  }
  return false;
}

export async function requireAdmin(idToken: string): Promise<AuthUser> {
  const user = await requireUser(idToken);
  const phone = user.email ? user.email.split("@")[0] : null;
  if (!(await isAdminUid(user.uid, phone))) throw new Error("غير مسموح — صلاحية أدمن مطلوبة");
  return user;
}

/* ------------------------------- Seed data -------------------------------- */

const DEFAULT_CONTENT: SiteContent = {
  heroTitle: "قوّتك بتتبني بالعِلم",
  heroSubtitle:
    "أكبر سنتر لياقة في كفر الشيخ. تدريب احترافي، أجهزة حديثة، ومتابعة شخصية — مفتوح ٢٤ ساعة.",
  menHours: "من ٧ مساءً حتى ١٢ ظهرًا",
  womenHours: "من ١٢ ظهرًا حتى ٧ مساءً",
  phones: ["01024999925", "01554457567", "01002010907"],
  branches: ["كفر الشيخ – بجوار مدرسة الزهور – إنرچي فيتنس سنتر", "كفر الشيخ – سيتي كلوب"],
  about:
    "في إنرچي فيتنس سنتر إحنا مؤمنين إن النتيجة بتيجي بالعلم مش بالحظ. برامج تدريب مبنية على أسس علمية، مدربين معتمدين، ومتابعة تغذية — عشان توصل لهدفك بأسرع وأأمن طريقة.",
};

const SEED_TRAINERS: Omit<Trainer, "id">[] = [
  {
    name: "كابتن خالد عليان",
    specialty: "Private Fitness & Basketball",
    price: 600,
    bio: "تدريب خاص وان تو وان لبناء اللياقة والقوة، مع برامج مخصصة للاعبي كرة السلة.",
    order: 1,
  },
];

const SEED_PLANS: Omit<Plan, "id">[] = [
  {
    name: "شهر واحد",
    price: 450,
    passes: 12,
    durationDays: 30,
    features: ["١٢ تمرين في الشهر", "دخول لكل الأجهزة", "متابعة بداية"],
    order: 1,
  },
  {
    name: "٣ شهور",
    price: 1150,
    passes: 40,
    durationDays: 90,
    features: ["٤٠ تمرين", "خطة تدريب مخصصة", "قياسات شهرية", "خصم على التمارين الخاصة"],
    highlighted: true,
    order: 2,
  },
  {
    name: "سنة كاملة",
    price: 3600,
    passes: 180,
    durationDays: 365,
    features: ["١٨٠ تمرين", "متابعة تغذية", "تجميد شهر مجانًا", "دخول للفرعين"],
    order: 3,
  },
];

const SEED_CLASSES: Omit<GymClass, "id">[] = [
  { name: "كروس فيت", trainer: "كابتن خالد عليان", days: [0, 2, 4], time: "20:00", durationMin: 60, capacity: 14, gender: "all", monthlyPrice: 500, sessionsPerMonth: 12, description: "تمرين شامل عالي الشدة للقوة والتحمل.", active: true },
  { name: "بوكس", trainer: "كابتن خالد عليان", days: [1, 3], time: "19:30", durationMin: 60, capacity: 12, gender: "men", monthlyPrice: 450, sessionsPerMonth: 8, description: "أساسيات الملاكمة واللياقة القتالية.", active: true },
  { name: "بادي شيب", trainer: "كابتن خالد عليان", days: [1, 3, 5], time: "15:00", durationMin: 45, capacity: 18, gender: "women", monthlyPrice: 400, sessionsPerMonth: 12, description: "نحت وشد الجسم بتمارين مناسبة للسيدات.", active: true },
  { name: "يوجا واستشفاء", trainer: "كابتن خالد عليان", days: [2, 4], time: "16:00", durationMin: 45, capacity: 15, gender: "women", monthlyPrice: 350, sessionsPerMonth: 8, description: "إطالة واسترخاء وتحسين المرونة.", active: true },
  { name: "Private Basketball", trainer: "كابتن خالد عليان", days: [4], time: "18:00", durationMin: 60, capacity: 8, gender: "all", monthlyPrice: 600, sessionsPerMonth: 4, description: "تدريب خاص لمهارات كرة السلة.", active: true },
];

export async function ensureSeed() {
  const meta = await fsGet("meta", "seed");
  if (meta?.done === true) return;
  await fsSet("site_content", "main", DEFAULT_CONTENT as unknown as Record<string, unknown>);
  for (const t of SEED_TRAINERS) await fsCreate("trainers", t as unknown as Record<string, unknown>);
  for (const p of SEED_PLANS) await fsCreate("plans", p as unknown as Record<string, unknown>);
  for (const c of SEED_CLASSES) await fsCreate("classes", c as unknown as Record<string, unknown>);
  await fsSet("meta", "seed", { done: true, at: new Date().toISOString() });
}

/* ------------------------------ Normalizing ------------------------------- */

type RawClass = Partial<GymClass> & { id: string; day?: number; price?: number; passes?: number };

/** بيوحّد شكل الكلاس القديم (يوم واحد) مع الشكل الجديد (أيام ثابتة + اشتراك شهري) */
export function normalizeClass(raw: RawClass): GymClass {
  const days =
    Array.isArray(raw.days) && raw.days.length
      ? [...new Set(raw.days.map((d) => Number(d)))].filter((d) => d >= 0 && d <= 6).sort()
      : typeof raw.day === "number"
        ? [raw.day]
        : [6];
  return {
    id: raw.id,
    name: raw.name ?? "كلاس",
    trainer: raw.trainer ?? "",
    days,
    time: raw.time ?? "19:00",
    durationMin: Number(raw.durationMin ?? 60),
    capacity: Number(raw.capacity ?? 15),
    gender: (raw.gender ?? "all") as GymClass["gender"],
    monthlyPrice: Number(raw.monthlyPrice ?? raw.price ?? 0),
    sessionsPerMonth: Number(raw.sessionsPerMonth ?? days.length * 4),
    description: raw.description ?? "",
    active: raw.active !== false,
  };
}

function isActiveSub(s: ClassSubscription, today: string) {
  return s.status === "active" && s.endISO >= today;
}

/* --------------------------------- Public --------------------------------- */

export async function loadSiteData() {
  await ensureSeed();
  const [content, trainers, plans] = await Promise.all([
    fsGet("site_content", "main"),
    fsList("trainers"),
    fsList("plans"),
  ]);
  return {
    content: { ...DEFAULT_CONTENT, ...(content ?? {}) } as SiteContent,
    trainers: (trainers as unknown as Trainer[]).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    plans: (plans as unknown as Plan[]).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
  };
}

export async function loadClasses(idToken?: string): Promise<ClassCard[]> {
  await ensureSeed();

  let uid: string | null = null;
  if (idToken) {
    try {
      uid = (await verifyIdToken(idToken)).uid;
    } catch {
      uid = null;
    }
  }

  const [classesRaw, subsRaw] = await Promise.all([
    fsList("classes"),
    fsList("class_subs"),
  ]);

  const today = cairoToday();
  const subs = (subsRaw as unknown as ClassSubscription[]).filter((s) => isActiveSub(s, today));

  return (classesRaw as unknown as RawClass[])
    .map(normalizeClass)
    .filter((c) => c.active !== false)
    .map((c) => {
      const forClass = subs.filter((s) => s.classId === c.id);
      const mine = uid ? forClass.find((s) => s.uid === uid) : undefined;
      return {
        ...c,
        subscribersCount: forClass.length,
        spotsLeft: Math.max(0, c.capacity - forClass.length),
        myEndISO: mine?.endISO ?? null,
      };
    })
    .sort((a, b) => (a.days[0] ?? 7) - (b.days[0] ?? 7) || a.time.localeCompare(b.time));
}

export async function loadClass(classId: string, idToken?: string): Promise<ClassCard | null> {
  const all = await loadClasses(idToken);
  return all.find((c) => c.id === classId) ?? null;
}

/* -------------------------------- Members --------------------------------- */

export async function ensureMemberProfile(uid: string, name: string, phone: string) {
  const existing = await fsGet("members", uid);
  if (existing) return existing as unknown as Member;
  const member = {
    name: name.trim().slice(0, 60),
    phone: normalizePhone(phone),
    passesRemaining: 0,
    planName: "بدون اشتراك",
    active: true,
    createdAt: new Date().toISOString(),
  };
  await fsSet("members", uid, member);
  return { id: uid, ...member } as Member;
}

export async function loadDashboard(uid: string) {
  const [memberRaw, subsRaw, classesRaw] = await Promise.all([
    fsGet("members", uid),
    fsQuery("class_subs", [{ field: "uid", op: "EQUAL", value: uid }], undefined, 100),
    fsList("classes"),
  ]);

  const today = cairoToday();
  const classes = (classesRaw as unknown as RawClass[]).map(normalizeClass);
  const all = subsRaw as unknown as ClassSubscription[];

  const decorate = (s: ClassSubscription) => {
    const c = classes.find((x) => x.id === s.classId);
    return {
      ...s,
      days: c?.days ?? [],
      time: c?.time ?? "",
      durationMin: c?.durationMin ?? 0,
      trainer: c?.trainer ?? "",
      sessionsPerMonth: c?.sessionsPerMonth ?? 0,
    };
  };

  return {
    member: (memberRaw as unknown as Member) ?? null,
    subscriptions: all
      .filter((s) => isActiveSub(s, today))
      .sort((a, b) => a.endISO.localeCompare(b.endISO))
      .map(decorate),
    expired: all
      .filter((s) => !isActiveSub(s, today))
      .sort((a, b) => b.endISO.localeCompare(a.endISO))
      .slice(0, 10)
      .map(decorate),
    isAdmin: await isAdminUid(uid, (memberRaw as unknown as Member | null)?.phone ?? null),
  };
}

/* ------------------------------ Subscribing ------------------------------- */

/** اشتراك العضو في كلاس معيّن — بالشهر، والأماكن محدودة بسعة الكلاس. */
export async function subscribeToClass(uid: string, classId: string, months: number) {
  const today = cairoToday();
  const subId = `${uid}__${classId}`;
  const countId = `class__${classId}`;

  const tx = await fsBeginTransaction();
  try {
    const docs = await fsGetInTransaction(tx, [
      { collection: "classes", id: classId },
      { collection: "members", id: uid },
      { collection: "class_subs", id: subId },
      { collection: "class_counts", id: countId },
    ]);

    const rawClass = docs[classId] as unknown as RawClass | null;
    const member = docs[uid] as unknown as Member | null;
    const existing = docs[subId] as unknown as ClassSubscription | null;
    const counter = docs[countId] as unknown as { activeCount?: number } | null;

    if (!rawClass) throw new Error("الكلاس ده مش موجود");
    const gymClass = normalizeClass({ ...rawClass, id: classId });
    if (gymClass.active === false) throw new Error("الكلاس ده مقفول حاليًا");
    if (!member) throw new Error("مفيش ملف عضوية — سجّل بياناتك الأول");
    if (member.active === false) throw new Error("العضوية موقوفة — كلّم الاستقبال");

    const stillActive = existing ? isActiveSub(existing, today) : false;
    if (!stillActive) {
      const taken = counter?.activeCount ?? 0;
      if (taken >= gymClass.capacity) throw new Error("الكلاس ده كامل العدد");
    }

    const startISO = stillActive && existing ? existing.startISO : today;
    const base = stillActive && existing ? existing.endISO : today;
    const endISO = addDays(base, months * 30);
    const price = gymClass.monthlyPrice * months;

    await fsCommit(tx, [
      {
        type: "update",
        collection: "class_subs",
        id: subId,
        data: {
          uid,
          classId,
          className: gymClass.name,
          memberName: member.name,
          memberPhone: member.phone,
          months: (stillActive && existing ? existing.months : 0) + months,
          price: (stillActive && existing ? existing.price : 0) + price,
          startISO,
          endISO,
          status: "active",
          createdAt: existing?.createdAt ?? new Date().toISOString(),
        },
      },
      {
        type: "update",
        collection: "class_counts",
        id: countId,
        data: {
          classId,
          activeCount: stillActive ? (counter?.activeCount ?? 1) : (counter?.activeCount ?? 0) + 1,
        },
      },
    ]);

    return { ok: true as const, endISO, price };
  } catch (error) {
    await fsRollback(tx);
    throw error;
  }
}

/** إلغاء اشتراك — العضو لنفسه أو الأدمن لأي حد. */
export async function cancelSubscription(subId: string) {
  const classId = subId.split("__")[1];
  const countId = `class__${classId}`;
  const tx = await fsBeginTransaction();
  try {
    const docs = await fsGetInTransaction(tx, [
      { collection: "class_subs", id: subId },
      { collection: "class_counts", id: countId },
    ]);
    const sub = docs[subId] as unknown as ClassSubscription | null;
    const counter = docs[countId] as unknown as { activeCount?: number } | null;
    if (!sub) throw new Error("الاشتراك مش موجود");

    await fsCommit(tx, [
      { type: "delete", collection: "class_subs", id: subId },
      {
        type: "update",
        collection: "class_counts",
        id: countId,
        data: { classId, activeCount: Math.max(0, (counter?.activeCount ?? 1) - 1) },
      },
    ]);
    return { ok: true as const };
  } catch (error) {
    await fsRollback(tx);
    throw error;
  }
}

/* --------------------------------- Admin ---------------------------------- */

export async function adminOverview() {
  await ensureSeed();
  const [classes, trainers, plans, members, subs, content] = await Promise.all([
    fsList("classes"),
    fsList("trainers"),
    fsList("plans"),
    fsList("members"),
    fsList("class_subs"),
    fsGet("site_content", "main"),
  ]);
  const today = cairoToday();
  return {
    classes: (classes as unknown as RawClass[])
      .map(normalizeClass)
      .sort((a, b) => (a.days[0] ?? 7) - (b.days[0] ?? 7) || a.time.localeCompare(b.time)),
    trainers: trainers as unknown as Trainer[],
    plans: (plans as unknown as Plan[]).sort((a, b) => (a.order ?? 99) - (b.order ?? 99)),
    members: (members as unknown as Member[]).sort((a, b) => a.name.localeCompare(b.name, "ar")),
    subscriptions: (subs as unknown as ClassSubscription[])
      .map((s) => ({ ...s, expired: !isActiveSub(s, today) }))
      .sort((a, b) => b.startISO.localeCompare(a.startISO)),
    content: { ...DEFAULT_CONTENT, ...(content ?? {}) } as SiteContent,
  };
}

export async function saveDoc(collection: string, id: string | null, data: Record<string, unknown>) {
  if (id) {
    await fsSet(collection, id, data);
    return { id };
  }
  return fsCreate(collection, data);
}

export async function removeDoc(collection: string, id: string) {
  await fsDelete(collection, id);
  return { ok: true as const };
}

export async function updateMemberPasses(memberId: string, passes: number, planName?: string) {
  const data: Record<string, unknown> = { passesRemaining: Math.max(0, Math.floor(passes)) };
  if (planName) data.planName = planName;
  await fsSet("members", memberId, data);
  return { ok: true as const };
}

export async function setMemberActive(memberId: string, active: boolean) {
  await fsSet("members", memberId, { active });
  return { ok: true as const };
}

export async function saveSiteContent(content: Partial<SiteContent>) {
  await fsSet("site_content", "main", content as Record<string, unknown>);
  return { ok: true as const };
}
