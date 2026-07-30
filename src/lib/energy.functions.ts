import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { ClassCard, Plan, SiteContent, Trainer } from "./types";

import {
  adminOverview,
  cancelSubscription,
  ensureMemberProfile,
  loadClass,
  loadClasses,
  loadDashboard,
  loadSiteData,
  removeDoc,
  requireAdmin,
  requireUser,
  saveDoc,
  saveSiteContent,
  setMemberActive,
  subscribeToClass,
  updateMemberPasses,
} from "./energy.server";

const token = z.string().min(10);

export const getSiteData = createServerFn({ method: "GET" }).handler(
  async (): Promise<{
    content: SiteContent | null;
    trainers: Trainer[];
    plans: Plan[];
    offline: boolean;
  }> => {
    try {
      const data = await loadSiteData();
      return { ...data, offline: false };
    } catch {
      // من غير مفاتيح Firebase الموقع بيفضل يشتغل بالمحتوى الافتراضي
      return { content: null, trainers: [], plans: [], offline: true };
    }
  },
);

export const getClasses = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ idToken: z.string().optional() }).parse(input))
  .handler(async ({ data }): Promise<ClassCard[]> => {
    try {
      return await loadClasses(data.idToken);
    } catch {
      return [];
    }
  });

export const getClassDetails = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ classId: z.string().min(1).max(64), idToken: z.string().optional() }).parse(input),
  )
  .handler(async ({ data }): Promise<ClassCard | null> => {
    try {
      return await loadClass(data.classId, data.idToken);
    } catch {
      return null;
    }
  });

export const registerMember = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        name: z.string().trim().min(2).max(60),
        phone: z.string().trim().min(8).max(20),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const user = await requireUser(data.idToken);
    return ensureMemberProfile(user.uid, data.name, data.phone);
  });

export const getDashboard = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ idToken: token }).parse(input))
  .handler(async ({ data }) => {
    const user = await requireUser(data.idToken);
    return loadDashboard(user.uid);
  });

export const subscribeClass = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        classId: z.string().min(1).max(64),
        months: z.number().int().min(1).max(12),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const user = await requireUser(data.idToken);
    return subscribeToClass(user.uid, data.classId, data.months);
  });

export const cancelMySubscription = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ idToken: token, classId: z.string().min(1).max(64) }).parse(input),
  )
  .handler(async ({ data }) => {
    const user = await requireUser(data.idToken);
    return cancelSubscription(`${user.uid}__${data.classId}`);
  });

/* --------------------------------- Admin ---------------------------------- */

export const getAdminData = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ idToken: token }).parse(input))
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    return adminOverview();
  });

export const adminSaveClass = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        id: z.string().max(64).nullable(),
        name: z.string().trim().min(2).max(60),
        trainer: z.string().trim().min(2).max(60),
        days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
        time: z.string().regex(/^\d{2}:\d{2}$/),
        durationMin: z.number().int().min(15).max(240),
        capacity: z.number().int().min(1).max(500),
        gender: z.enum(["men", "women", "all"]),
        monthlyPrice: z.number().min(0).max(100000),
        sessionsPerMonth: z.number().int().min(1).max(60),
        description: z.string().max(300).optional(),
        active: z.boolean(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    const { idToken: _t, id, ...rest } = data;
    return saveDoc("classes", id, { ...rest, days: [...new Set(rest.days)].sort() });
  });

export const adminCancelSubscription = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ idToken: token, subId: z.string().min(3).max(200) }).parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    return cancelSubscription(data.subId);
  });

export const adminSaveTrainer = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        id: z.string().max(64).nullable(),
        name: z.string().trim().min(2).max(60),
        specialty: z.string().trim().min(2).max(80),
        price: z.number().min(0).max(100000),
        bio: z.string().max(400).optional(),
        order: z.number().int().min(0).max(99).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    const { idToken: _t, id, ...rest } = data;
    return saveDoc("trainers", id, rest);
  });

export const adminSubscribeMember = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        memberId: z.string().min(1).max(64),
        classId: z.string().min(1).max(64),
        months: z.number().int().min(1).max(12),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    return subscribeToClass(data.memberId, data.classId, data.months);
  });


export const adminDelete = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        collection: z.enum(["classes", "trainers", "plans"]),
        id: z.string().min(1).max(64),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    return removeDoc(data.collection, data.id);
  });

export const adminUpdateMember = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        memberId: z.string().min(1).max(64),
        passes: z.number().int().min(0).max(10000),
        planName: z.string().max(60).optional(),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    return updateMemberPasses(data.memberId, data.passes, data.planName);
  });

export const adminToggleMember = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({ idToken: token, memberId: z.string().min(1).max(64), active: z.boolean() })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    return setMemberActive(data.memberId, data.active);
  });

export const adminSaveContent = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z
      .object({
        idToken: token,
        heroTitle: z.string().trim().min(2).max(120),
        heroSubtitle: z.string().trim().min(2).max(400),
        menHours: z.string().max(80),
        womenHours: z.string().max(80),
        about: z.string().max(1200),
        phones: z.array(z.string().max(20)).max(6),
        branches: z.array(z.string().max(160)).max(6),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    await requireAdmin(data.idToken);
    const { idToken: _t, ...rest } = data;
    return saveSiteContent(rest);
  });
