import React, { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Upload,
  X,
  Star,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { uploadAssetFile } from '../../services/api';
import { Project, ProjectCategory, ProjectStatus } from '../../types/hub';

const CATEGORIES: ProjectCategory[] = [
  'Business Websites',
  'Management Systems',
  'E-commerce',
  'Education Systems',
  'Travel Websites',
  'Personal Projects',
];

const STATUSES: ProjectStatus[] = ['Completed', 'In Development', 'Maintenance', 'Archived'];

const EMPTY_FORM = {
  title: '',
  slug: '',
  shortSummary: '',
  description: '',
  category: 'Management Systems' as ProjectCategory,
  thumbnailUrl: '',
  screenshots: [] as string[],
  technologies: [] as string[],
  completionDate: '',
  status: 'Completed' as ProjectStatus,
  liveUrl: '',
  githubUrl: '',
  featured: false,
  published: true,
};

export const AdminProjectsPage: React.FC = () => {
  const { allProjects, saveProject, removeProject } = useData();
  const { getIdToken } = useAuth();
  const { notify, confirm } = useToast();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'ALL' | ProjectCategory>('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [techInput, setTechInput] = useState('');
  const [screenshotInput, setScreenshotInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allProjects.filter((p) => {
      if (catFilter !== 'ALL' && p.category !== catFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.technologies || []).some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [allProjects, search, catFilter]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setTechInput('');
    setScreenshotInput('');
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      slug: p.slug,
      shortSummary: p.shortSummary || '',
      description: p.description,
      category: p.category,
      thumbnailUrl: p.thumbnailUrl || '',
      screenshots: p.screenshots || [],
      technologies: p.technologies || [],
      completionDate: p.completionDate || '',
      status: p.status,
      liveUrl: p.liveUrl || '',
      githubUrl: p.githubUrl || '',
      featured: p.featured,
      published: p.published,
    });
    setTechInput('');
    setScreenshotInput('');
    setModalOpen(true);
  };

  const handleUploadImage = async (
    file: File,
    target: 'thumbnail' | 'screenshot'
  ) => {
    setUploading(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication required');
      const uploaded = await uploadAssetFile(file, token);
      if (target === 'thumbnail') {
        setForm((f) => ({ ...f, thumbnailUrl: uploaded.url }));
      } else {
        setForm((f) => ({
          ...f,
          screenshots: [...f.screenshots, uploaded.url].slice(0, 10),
        }));
      }
      notify('Image uploaded', 'success');
    } catch (err) {
      notify(
        'Upload failed',
        'error',
        err instanceof Error ? err.message : 'Unable to upload file'
      );
    } finally {
      setUploading(false);
    }
  };

  const addTechTag = () => {
    const clean = techInput.trim();
    if (!clean) return;
    if (!form.technologies.includes(clean)) {
      setForm((f) => ({
        ...f,
        technologies: [...f.technologies, clean].slice(0, 15),
      }));
    }
    setTechInput('');
  };

  const addScreenshotUrl = () => {
    const clean = screenshotInput.trim();
    if (!clean) return;
    setForm((f) => ({
      ...f,
      screenshots: [...f.screenshots, clean].slice(0, 10),
    }));
    setScreenshotInput('');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.description.trim()) {
      notify('Title and description are required', 'error');
      return;
    }
    setSaving(true);
    try {
      await saveProject({
        id: editingId || undefined,
        ...form,
        isDemo: false,
      });
      notify(editingId ? 'Project updated' : 'Project created', 'success');
      setModalOpen(false);
    } catch (err) {
      notify('Save failed', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (project: Project) => {
    const ok = await confirm({
      title: `Delete "${project.title}"?`,
      message: 'This project will be permanently removed from Firestore and the public portfolio.',
      confirmLabel: 'Delete Project',
      destructive: true,
    });
    if (!ok) return;
    try {
      await removeProject(project.id);
      notify('Project deleted', 'success');
    } catch (err) {
      notify('Delete failed', 'error', err instanceof Error ? err.message : 'Error');
    }
  };

  const quickToggle = async (project: Project, field: 'published' | 'featured') => {
    try {
      await saveProject({
        ...project,
        [field]: !project[field],
      });
      notify(
        field === 'published'
          ? !project.published
            ? 'Project published to portfolio'
            : 'Project unpublished'
          : !project.featured
          ? 'Marked as featured'
          : 'Removed from featured',
        'success'
      );
    } catch (err) {
      notify('Update failed', 'error', err instanceof Error ? err.message : 'Error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px] max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
            />
          </div>

          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value as 'ALL' | ProjectCategory)}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] px-3.5 py-2 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
          >
            <option value="ALL">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Project</span>
        </button>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No projects match your current filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <th className="px-5 py-3.5 font-medium">Project</th>
                  <th className="px-5 py-3.5 font-medium">Category</th>
                  <th className="px-5 py-3.5 font-medium">Status</th>
                  <th className="px-5 py-3.5 font-medium">Visibility</th>
                  <th className="px-5 py-3.5 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        {p.thumbnailUrl ? (
                          <img
                            src={p.thumbnailUrl}
                            alt={p.title}
                            referrerPolicy="no-referrer"
                            className="w-12 h-9 rounded-lg object-cover border border-slate-200 dark:border-slate-700 shrink-0"
                          />
                        ) : (
                          <div className="w-12 h-9 rounded-lg bg-slate-200 dark:bg-slate-800 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900 dark:text-white truncate">
                            {p.title}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-mono truncate max-w-xs">
                            {(p.technologies || []).slice(0, 4).join(' · ')}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {p.category}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {p.status}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => quickToggle(p, 'published')}
                          title="Toggle published"
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                            p.published
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                          }`}
                        >
                          {p.published ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          <span>{p.published ? 'Published' : 'Draft'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => quickToggle(p, 'featured')}
                          title="Toggle featured"
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            p.featured
                              ? 'text-amber-400 bg-amber-500/10'
                              : 'text-slate-400 hover:text-amber-400'
                          }`}
                        >
                          <Star className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                          aria-label="Edit project"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                          aria-label="Delete project"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
        >
          <div className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 sm:p-8 shadow-2xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                {editingId ? 'Edit Project' : 'Create New Project'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-6 space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Project Title
                  </label>
                  <input
                    type="text"
                    required
                    value={form.title}
                    onChange={(e) => setForm({ ...form, title: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Category
                  </label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value as ProjectCategory })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Development Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as ProjectStatus })}
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Completion Date (e.g. 2026-08)
                  </label>
                  <input
                    type="text"
                    value={form.completionDate}
                    onChange={(e) => setForm({ ...form, completionDate: e.target.value })}
                    placeholder="2026-08"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Short Summary
                </label>
                <input
                  type="text"
                  maxLength={300}
                  value={form.shortSummary}
                  onChange={(e) => setForm({ ...form, shortSummary: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Full Description
                </label>
                <textarea
                  required
                  rows={4}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                />
              </div>

              {/* Thumbnail Upload or URL */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Thumbnail Image
                </label>
                <div className="flex flex-wrap gap-3">
                  <input
                    type="text"
                    value={form.thumbnailUrl}
                    onChange={(e) => setForm({ ...form, thumbnailUrl: e.target.value })}
                    placeholder="Image URL or upload..."
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                  <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500 cursor-pointer">
                    <Upload className="w-4 h-4" />
                    <span>{uploading ? 'Uploading...' : 'Upload'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadImage(file, 'thumbnail');
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Multiple Screenshots */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Project Screenshots ({form.screenshots.length}/10)
                </label>
                <div className="flex flex-wrap gap-2 mb-2">
                  <input
                    type="text"
                    value={screenshotInput}
                    onChange={(e) => setScreenshotInput(e.target.value)}
                    placeholder="Paste screenshot URL..."
                    className="flex-1 min-w-[200px] rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={addScreenshotUrl}
                    className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-white cursor-pointer"
                  >
                    Add URL
                  </button>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Shot</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadImage(file, 'screenshot');
                      }}
                    />
                  </label>
                </div>
                {form.screenshots.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {form.screenshots.map((url, idx) => (
                      <div key={`${url}-${idx}`} className="relative group">
                        <img
                          src={url}
                          alt={`Screenshot ${idx + 1}`}
                          referrerPolicy="no-referrer"
                          className="w-20 h-14 object-cover rounded-lg border border-slate-700"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              screenshots: f.screenshots.filter((_, i) => i !== idx),
                            }))
                          }
                          className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs"
                        >
                          &times;
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Technology Tags */}
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Technology Stack Tags
                </label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={techInput}
                    onChange={(e) => setTechInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        addTechTag();
                      }
                    }}
                    placeholder="e.g. React, PostgreSQL, Three.js"
                    className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2 text-sm text-slate-900 dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={addTechTag}
                    className="px-4 py-2 text-xs font-semibold rounded-xl bg-slate-800 text-white cursor-pointer"
                  >
                    Add Tag
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {form.technologies.map((tech) => (
                    <span
                      key={tech}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-cyan-300"
                    >
                      <span>{tech}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setForm((f) => ({
                            ...f,
                            technologies: f.technologies.filter((t) => t !== tech),
                          }))
                        }
                        className="text-slate-400 hover:text-rose-400"
                      >
                        &times;
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    Live Demo URL
                  </label>
                  <input
                    type="url"
                    value={form.liveUrl}
                    onChange={(e) => setForm({ ...form, liveUrl: e.target.value })}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                    GitHub Repository URL
                  </label>
                  <input
                    type="url"
                    value={form.githubUrl}
                    onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
                    placeholder="https://github.com/..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm text-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                    className="rounded border-slate-600"
                  />
                  <span>Publish to Public Portfolio</span>
                </label>
                <label className="inline-flex items-center gap-2 text-sm text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.featured}
                    onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                    className="rounded border-slate-600"
                  />
                  <span>Mark as Featured</span>
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
