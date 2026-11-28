import React, { useEffect, useState } from 'react';
import { Save, Upload, Database } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useToast } from '../../context/ToastContext';
import { uploadAssetFile } from '../../services/api';
import { WebsiteSettings } from '../../types/hub';

export const AdminWebsiteSettingsPage: React.FC = () => {
  const { websiteSettings, saveWebsiteSettings, seedWorkspace } = useData();
  const { getIdToken } = useAuth();
  const { setTheme } = useTheme();
  const { notify, confirm } = useToast();

  const [form, setForm] = useState<WebsiteSettings>(websiteSettings);
  const [saving, setSaving] = useState(false);
  const [seeding, setSeeding] = useState(false);

  useEffect(() => {
    setForm(websiteSettings);
  }, [websiteSettings]);

  const handleUploadLogo = async (file: File) => {
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication required');
      const uploaded = await uploadAssetFile(file, token);
      setForm((prev) => ({ ...prev, logoUrl: uploaded.url }));
      notify('Logo uploaded', 'success');
    } catch (err) {
      notify('Upload failed', 'error', err instanceof Error ? err.message : 'Error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveWebsiteSettings(form);
      setTheme(form.defaultTheme);
      notify('Website settings saved', 'success');
    } catch (err) {
      notify('Save failed', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  const handleReseed = async () => {
    const ok = await confirm({
      title: 'Restore Sample Demo Records?',
      message:
        'This restores the initial sample projects (SOM TREVEL, School Management, Warehouse, Rule Live, E-Commerce), skills, and demo clients.',
      confirmLabel: 'Restore Demo Data',
    });
    if (!ok) return;
    setSeeding(true);
    try {
      await seedWorkspace();
      notify('Demo workspace records restored', 'success');
    } catch (err) {
      notify('Seed failed', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 sm:p-8 space-y-5"
      >
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
          Site Branding, SEO &amp; Theme
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">Website Title</label>
            <input
              type="text"
              required
              value={form.siteTitle}
              onChange={(e) => setForm({ ...form, siteTitle: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1.5">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Portfolio Logo</label>
          <div className="flex flex-wrap items-center gap-3">
            <input
              type="text"
              value={form.logoUrl || ''}
              onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
              placeholder="Logo URL or upload image..."
              className="flex-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
            />
            <label className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer hover:border-cyan-500">
              <Upload className="w-4 h-4" />
              <span>Upload Logo</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUploadLogo(file);
                }}
              />
            </label>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">SEO Meta Title</label>
          <input
            type="text"
            value={form.metaTitle || ''}
            onChange={(e) => setForm({ ...form, metaTitle: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">SEO Meta Description</label>
          <textarea
            rows={3}
            value={form.metaDescription || ''}
            onChange={(e) => setForm({ ...form, metaDescription: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold mb-1.5">Default Theme Preference</label>
          <select
            value={form.defaultTheme}
            onChange={(e) =>
              setForm({ ...form, defaultTheme: e.target.value as 'dark' | 'light' })
            }
            className="w-full sm:w-56 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          >
            <option value="dark">Futuristic Dark Mode</option>
            <option value="light">Clean Light Mode</option>
          </select>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Saving...' : 'Save Website Settings'}</span>
          </button>
        </div>
      </form>

      <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
            Demo Workspace Data
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Re-insert initial sample projects, skills, websites, and client records if needed.
          </p>
        </div>
        <button
          type="button"
          disabled={seeding}
          onClick={handleReseed}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:border-cyan-500 cursor-pointer shrink-0"
        >
          <Database className="w-4 h-4 text-cyan-500" />
          <span>{seeding ? 'Restoring...' : 'Restore Sample Data'}</span>
        </button>
      </div>
    </div>
  );
};
