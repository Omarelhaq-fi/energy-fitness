export type GymClass = {
  id: string;
  name: string;
  trainer: string;
  /** أيام الكلاس الثابتة في الأسبوع — 0 = الأحد ... 6 = السبت */
  days: number[];
  /** ميعاد الكلاس الثابت "18:30" */
  time: string;
  durationMin: number;
  /** أقصى عدد مشتركين في الكلاس */
  capacity: number;
  gender: "men" | "women" | "all";
  /** سعر الاشتراك في الشهر */
  monthlyPrice: number;
  /** عدد الحصص اللي بتتاخد في الشهر */
  sessionsPerMonth: number;
  description?: string;
  active: boolean;
};

/** كلاس بمعلومات الاشتراك للعضو الحالي (للعرض العام) */
export type ClassCard = GymClass & {
  subscribersCount: number;
  spotsLeft: number;
  myEndISO: string | null;
};

export type ClassSubscription = {
  id: string;
  uid: string;
  classId: string;
  className: string;
  memberName: string;
  memberPhone: string;
  months: number;
  price: number;
  startISO: string;
  endISO: string;
  status: "active" | "cancelled";
  createdAt: string;
};

export type Member = {
  id: string;
  name: string;
  phone: string;
  passesRemaining: number;
  planName: string;
  active: boolean;
  createdAt: string;
};

export type Trainer = {
  id: string;
  name: string;
  specialty: string;
  price: number;
  bio?: string;
  order?: number;
};

export type Plan = {
  id: string;
  name: string;
  price: number;
  passes: number;
  durationDays: number;
  features: string[];
  highlighted?: boolean;
  order?: number;
};

export type SiteContent = {
  heroTitle: string;
  heroSubtitle: string;
  menHours: string;
  womenHours: string;
  phones: string[];
  branches: string[];
  about: string;
};
