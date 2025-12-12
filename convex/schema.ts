import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";
import { authTables } from "@convex-dev/auth/server";

const applicationTables = {
  projects: defineTable({
    title: v.string(),
    description: v.string(),
    type: v.union(v.literal("text"), v.literal("pdf"), v.literal("url"), v.literal("folder")),
    content: v.optional(v.string()), // URL for links, file ID for PDFs, or text content
    pdfId: v.optional(v.id("_storage")),
    githubUrl: v.optional(v.string()),
    tags: v.array(v.string()),
    featured: v.boolean(),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),

  contacts: defineTable({
    name: v.string(),
    email: v.string(),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),

  settings: defineTable({
    key: v.string(),
    value: v.string(),
  }).index("by_key", ["key"]),

  adminSessions: defineTable({
    userId: v.id("users"),
    email: v.string(),
    createdAt: v.number(),
    expiresAt: v.number(),
    isActive: v.boolean(),
  }).index("by_user_id", ["userId"]),
};

export default defineSchema({
  ...authTables,
  ...applicationTables,
});
