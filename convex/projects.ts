import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const projects = await ctx.db
      .query("projects")
      .withIndex("by_created_at")
      .order("desc")
      .collect();

    return Promise.all(
      projects.map(async (project) => ({
        ...project,
        pdfUrl: project.pdfId ? await ctx.storage.getUrl(project.pdfId) : null,
      }))
    );
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    type: v.union(v.literal("text"), v.literal("pdf"), v.literal("url"), v.literal("folder")),
    content: v.optional(v.string()),
    pdfId: v.optional(v.id("_storage")),
    githubUrl: v.optional(v.string()),
    tags: v.array(v.string()),
    featured: v.boolean(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projects", {
      ...args,
      createdAt: Date.now(),
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("projects"),
    title: v.string(),
    description: v.string(),
    type: v.union(v.literal("text"), v.literal("pdf"), v.literal("url"), v.literal("folder")),
    content: v.optional(v.string()),
    pdfId: v.optional(v.id("_storage")),
    githubUrl: v.optional(v.string()),
    tags: v.array(v.string()),
    featured: v.boolean(),
  },
  handler: async (ctx, args) => {
    const { id, ...updates } = args;
    return await ctx.db.patch(id, updates);
  },
});

export const remove = mutation({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.delete(args.id);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});
