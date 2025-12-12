"use node";

import { action } from "./_generated/server";
import { v } from "convex/values";
import { api } from "./_generated/api";

export const sendContactEmail = action({
  args: {
    name: v.string(),
    email: v.string(),
    message: v.string(),
  },
  handler: async (ctx, args) => {
    // Using a simple email service - in production, you'd use a proper email service
    // For now, we'll just log the message and store it in the database
    console.log("Contact form submission:", args);
    
    // Store the contact in the database
    await ctx.runMutation(api.contacts.create, args);
    
    // In a real implementation, you would send an email here
    // using a service like Resend, SendGrid, or Nodemailer
    
    return { success: true };
  },
});
