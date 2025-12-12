import { action } from "./_generated/server";
import { v } from "convex/values";

export const createRepository = action({
  args: {
    name: v.string(),
    description: v.string(),
    files: v.array(v.object({
      path: v.string(),
      content: v.string(),
    })),
  },
  handler: async (ctx, args) => {
    const githubToken = process.env.GITHUB_TOKEN;
    const githubUsername = process.env.GITHUB_USERNAME;

    if (!githubToken || !githubUsername) {
      throw new Error("GitHub credentials not configured. Please set GITHUB_TOKEN and GITHUB_USERNAME environment variables.");
    }

    try {
      // Create repository
      const createRepoResponse = await fetch("https://api.github.com/user/repos", {
        method: "POST",
        headers: {
          "Authorization": `token ${githubToken}`,
          "Content-Type": "application/json",
          "User-Agent": "Portfolio-App",
        },
        body: JSON.stringify({
          name: args.name,
          description: args.description,
          private: false,
          auto_init: true,
        }),
      });

      if (!createRepoResponse.ok) {
        const errorData = await createRepoResponse.json();
        console.error("GitHub API error:", errorData);
        throw new Error(`Failed to create repository: ${createRepoResponse.statusText}`);
      }

      const repo = await createRepoResponse.json();

      // Upload files
      for (const file of args.files) {
        const uploadResponse = await fetch(
          `https://api.github.com/repos/${githubUsername}/${args.name}/contents/${file.path}`,
          {
            method: "PUT",
            headers: {
              "Authorization": `token ${githubToken}`,
              "Content-Type": "application/json",
              "User-Agent": "Portfolio-App",
            },
            body: JSON.stringify({
              message: `Add ${file.path}`,
              content: btoa(file.content), // Base64 encode
            }),
          }
        );

        if (!uploadResponse.ok) {
          const errorData = await uploadResponse.json();
          console.error(`Failed to upload ${file.path}:`, errorData);
        }
      }

      return repo.html_url;
    } catch (error) {
      console.error("GitHub API error:", error);
      throw new Error("Failed to create GitHub repository. Please check your GitHub credentials and try again.");
    }
  },
});
