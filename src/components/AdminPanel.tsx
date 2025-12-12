import React, { useState } from "react";
import { motion } from "framer-motion";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { SignOutButton } from "../SignOutButton";
import { toast } from "sonner";

export default function AdminPanel() {
  const [activeTab, setActiveTab] = useState("projects");
  const projects = useQuery(api.projects.list) || [];
  const contacts = useQuery(api.contacts.list) || [];

  return (
    <div className="admin-panel">
      <header className="admin-header">
        <h1>Admin Panel</h1>
        <SignOutButton />
      </header>

      <div className="admin-content">
        <nav className="admin-nav">
          <button
            className={`nav-tab ${activeTab === "projects" ? "active" : ""}`}
            onClick={() => setActiveTab("projects")}
          >
            Projects
          </button>
          <button
            className={`nav-tab ${activeTab === "contacts" ? "active" : ""}`}
            onClick={() => setActiveTab("contacts")}
          >
            Messages
          </button>
        </nav>

        <main className="admin-main">
          {activeTab === "projects" && <ProjectsManager projects={projects} />}
          {activeTab === "contacts" && <ContactsManager contacts={contacts} />}
        </main>
      </div>
    </div>
  );
}

function ProjectsManager({ projects }: { projects: any[] }) {
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);

  return (
    <div className="projects-manager">
      <div className="manager-header">
        <h2>Projects</h2>
        <button
          className="btn-primary"
          onClick={() => setShowForm(true)}
        >
          Add Project
        </button>
      </div>

      {showForm && (
        <ProjectForm
          project={editingProject}
          onClose={() => {
            setShowForm(false);
            setEditingProject(null);
          }}
        />
      )}

      <div className="projects-list">
        {projects.map((project) => (
          <div key={project._id} className="project-item">
            <div className="project-info">
              <h3>{project.title}</h3>
              <p>{project.description}</p>
              <div className="project-meta">
                <span className="type-badge">{project.type}</span>
                <span className="date">
                  {new Date(project.createdAt).toLocaleDateString()}
                </span>
              </div>
            </div>
            <div className="project-actions">
              <button
                onClick={() => {
                  setEditingProject(project);
                  setShowForm(true);
                }}
              >
                Edit
              </button>
              <DeleteProjectButton projectId={project._id} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ProjectForm({ project, onClose }: { project?: any; onClose: () => void }) {
  const [formData, setFormData] = useState({
    title: project?.title || "",
    description: project?.description || "",
    type: project?.type || "text",
    content: project?.content || "",
    tags: project?.tags?.join(", ") || "",
    featured: project?.featured || false,
  });
  const [file, setFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createProject = useMutation(api.projects.create);
  const updateProject = useMutation(api.projects.update);
  const generateUploadUrl = useMutation(api.projects.generateUploadUrl);
  const createGithubRepo = useMutation(api.github.createRepository as any);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      let pdfId = project?.pdfId;
      let githubUrl = project?.githubUrl;

      // Handle file upload
      if (file && formData.type === "pdf") {
        const uploadUrl = await generateUploadUrl();
        const result = await fetch(uploadUrl, {
          method: "POST",
          headers: { "Content-Type": file.type },
          body: file,
        });
        const { storageId } = await result.json();
        pdfId = storageId;
      }

      // Handle GitHub repo creation
      if (formData.type === "folder" && file) {
        // This is a simplified version - in reality, you'd need to handle zip files
        const repoName = formData.title.toLowerCase().replace(/\s+/g, "-");
        githubUrl = await createGithubRepo({
          name: repoName,
          description: formData.description,
          files: [
            {
              path: "README.md",
              content: `# ${formData.title}\n\n${formData.description}`,
            },
          ],
        });
      }

      const projectData = {
        title: formData.title,
        description: formData.description,
        type: formData.type as any,
        content: formData.content || undefined,
        pdfId,
        githubUrl,
        tags: formData.tags.split(",").map((tag: string) => tag.trim()).filter(Boolean),
        featured: formData.featured,
      };

      if (project) {
        await updateProject({ id: project._id, ...projectData });
        toast.success("Project updated successfully!");
      } else {
        await createProject(projectData);
        toast.success("Project created successfully!");
      }

      onClose();
    } catch (error) {
      toast.error("Failed to save project");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <motion.div
      className="modal-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className="modal-content"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.8, opacity: 0 }}
      >
        <div className="modal-header">
          <h3>{project ? "Edit Project" : "Add Project"}</h3>
          <button onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="project-form">
          <div className="form-group">
            <label>Title</label>
            <input
              type="text"
              value={formData.title}
              onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              required
            />
          </div>

          <div className="form-group">
            <label>Description</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              required
              rows={3}
            />
          </div>

          <div className="form-group">
            <label>Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
            >
              <option value="text">Text</option>
              <option value="pdf">PDF</option>
              <option value="url">URL</option>
              <option value="folder">Folder</option>
            </select>
          </div>

          {formData.type === "url" && (
            <div className="form-group">
              <label>URL</label>
              <input
                type="url"
                value={formData.content}
                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                required
              />
            </div>
          )}

          {(formData.type === "pdf" || formData.type === "folder") && (
            <div className="form-group">
              <label>File</label>
              <input
                type="file"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                accept={formData.type === "pdf" ? ".pdf" : "*"}
              />
            </div>
          )}

          <div className="form-group">
            <label>Tags (comma-separated)</label>
            <input
              type="text"
              value={formData.tags}
              onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
              placeholder="React, TypeScript, Node.js"
            />
          </div>

          <div className="form-group">
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
              />
              Featured Project
            </label>
          </div>

          <div className="form-actions">
            <button type="button" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" disabled={isSubmitting} className="btn-primary">
              {isSubmitting ? "Saving..." : "Save"}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

function DeleteProjectButton({ projectId }: { projectId: string }) {
  const deleteProject = useMutation(api.projects.remove);

  const handleDelete = async () => {
    if (confirm("Are you sure you want to delete this project?")) {
      try {
        await deleteProject({ id: projectId as any });
        toast.success("Project deleted successfully!");
      } catch (error) {
        toast.error("Failed to delete project");
      }
    }
  };

  return (
    <button onClick={handleDelete} className="btn-danger">
      Delete
    </button>
  );
}

function ContactsManager({ contacts }: { contacts: any[] }) {
  return (
    <div className="contacts-manager">
      <h2>Contact Messages</h2>
      <div className="contacts-list">
        {contacts.map((contact) => (
          <div key={contact._id} className="contact-item">
            <div className="contact-header">
              <h3>{contact.name}</h3>
              <span className="contact-email">{contact.email}</span>
              <span className="contact-date">
                {new Date(contact.createdAt).toLocaleDateString()}
              </span>
            </div>
            <p className="contact-message">{contact.message}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
