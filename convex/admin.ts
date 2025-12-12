import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";

// Single admin email and password (prefer setting via env vars).
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || "firdavsibragimov284@gmail.com";
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "mikasaackerman";
const ADMIN_EMAILS = [ADMIN_EMAIL];

// Foydalanuvchi admin ekanligini tekshirish
export const isUserAdmin = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return false;
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.email) {
      return false;
    }

    return ADMIN_EMAILS.includes(user.email);
  },
});

// Admin sessiyasini yaratish
export const createAdminSession = mutation({
  args: {
    password: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      throw new Error("Avval tizimga kiring");
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.email) {
      throw new Error("Foydalanuvchi ma'lumotlari topilmadi");
    }

    // Email admin ro'yxatida ekanligini tekshirish
    if (!ADMIN_EMAILS.includes(user.email)) {
      throw new Error("Sizda admin huquqlari yo'q");
    }

    // Admin parolini tekshirish
    if (args.password !== ADMIN_PASSWORD) {
      throw new Error("Noto'g'ri admin paroli");
    }

    // Admin sessiyasini saqlash
    const sessionId = await ctx.db.insert("adminSessions", {
      userId: userId,
      email: user.email,
      createdAt: Date.now(),
      expiresAt: Date.now() + 24 * 60 * 60 * 1000, // 24 soat
      isActive: true,
    });

    return { sessionId, email: user.email };
  },
});

// Admin sessiyasini tekshirish
export const checkAdminSession = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return { isAdmin: false, reason: "Tizimga kirmagan" };
    }

    const user = await ctx.db.get(userId);
    if (!user || !user.email) {
      return { isAdmin: false, reason: "Foydalanuvchi ma'lumotlari yo'q" };
    }

    // Email tekshirish
    if (!ADMIN_EMAILS.includes(user.email)) {
      return { isAdmin: false, reason: "Admin huquqlari yo'q" };
    }

    // Aktiv sessiya borligini tekshirish
    const activeSession = await ctx.db
      .query("adminSessions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .filter((q) =>
        q.and(
          q.eq(q.field("isActive"), true),
          q.gt(q.field("expiresAt"), Date.now())
        )
      )
      .first();

    if (!activeSession) {
      return {
        isAdmin: false,
        reason: "Admin sessiyasi yo'q yoki muddati tugagan",
      };
    }

    return {
      isAdmin: true,
      email: user.email,
      sessionId: activeSession._id,
    };
  },
});

// Admin sessiyasini tugatish
export const logoutAdmin = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (!userId) {
      return;
    }

    // Barcha aktiv sessiyalarni o'chirish
    const sessions = await ctx.db
      .query("adminSessions")
      .withIndex("by_user_id", (q) => q.eq("userId", userId))
      .filter((q) => q.eq(q.field("isActive"), true))
      .collect();

    for (const session of sessions) {
      await ctx.db.patch(session._id, { isActive: false });
    }
  },
});
