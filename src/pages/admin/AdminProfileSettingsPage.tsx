import React, { useEffect, useState } from 'react';
import { Upload, Save, FileText } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { uploadAssetFile } from '../../services/api';
import { ProfileSettings } from '../../types/hub';

export const AdminProfileSettingsPage: React.FC = () => {
  const { profileSettings, saveProfileSettings } = useData();
  const { getIdToken } = useAuth();
  const { notify } = useToast();

  const [form, setForm] = useState<ProfileSettings>(profileSettings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    setForm(profileSettings);
  }, [profileSettings]);

  const handleUpload = async (file: File, field: 'avatarUrl' | 'cvUrl') => {
    setUploading(true);
    try {
      const token = await getIdToken();
      if (!token) throw new Error('Authentication required');
      const uploaded = await uploadAssetFile(file, token);
      setForm((prev) => ({ ...prev, [field]: uploaded.url }));
      notify(field === 'avatarUrl' ? 'Profile photo uploaded' : 'CV PDF uploaded', 'success');
    } catch (err) {
      notify('Upload failed', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await saveProfileSettings(form);
      notify('Profile settings saved', 'success');
    } catch (err) {
      notify('Save failed', 'error', err instanceof Error ? err.message : 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="max-w-4xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 sm:p-8 space-y-6"
    >
      <div className="flex flex-wrap items-center gap-6 pb-6 border-b border-slate-200 dark:border-slate-800">
        {form.avatarUrl ? (
          <img
            src={form.avatarUrl}
            alt={form.developerName}
            referrerPolicy="no-referrer"
            className="w-20 h-20 rounded-full object-cover border-2 border-cyan-500/50"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-slate-800" />
        )}
        <div className="space-y-2">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            Developer Identity &amp; CV
          </h2>
          <div className="flex flex-wrap gap-3">
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer hover:border-cyan-500">
              <Upload className="w-3.5 h-3.5" />
              <span>{uploading ? 'Uploading...' : 'Upload Portrait'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(file, 'avatarUrl');
                }}
              />
            </label>
            <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 cursor-pointer hover:border-cyan-500">
              <FileText className="w-3.5 h-3.5" />
              <span>Upload CV (PDF)</span>
              <input
                type="file"
                accept="application/pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleUpload(file, 'cvUrl');
                }}
              />
            </label>
          </div>
          {form.cvUrl && (
            <p className="text-xs text-cyan-500">Active CV: {form.cvUrl}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1.5">Developer Name</label>
          <input
            type="text"
            required
            value={form.developerName}
            onChange={(e) => setForm({ ...form, developerName: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">Hero Subtitle / Role</label>
          <input
            type="text"
            value={form.headline || ''}
            onChange={(e) => setForm({ ...form, headline: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold mb-1.5">Short Biography</label>
        <textarea
          required
          rows={3}
          value={form.biography}
          onChange={(e) => setForm({ ...form, biography: e.target.value })}
          className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1.5">Developer Journey</label>
          <textarea
            rows={3}
            value={form.journey || ''}
            onChange={(e) => setForm({ ...form, journey: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">Education</label>
          <textarea
            rows={3}
            value={form.education || ''}
            onChange={(e) => setForm({ ...form, education: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">Experience</label>
          <textarea
            rows={3}
            value={form.experience || ''}
            onChange={(e) => setForm({ ...form, experience: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">Career Goals</label>
          <textarea
            rows={3}
            value={form.careerGoals || ''}
            onChange={(e) => setForm({ ...form, careerGoals: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1.5">Contact Email</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">Phone Number</label>
          <input
            type="text"
            value={form.phone || ''}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">WhatsApp Number</label>
          <input
            type="text"
            value={form.whatsapp || ''}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold mb-1.5">GitHub URL</label>
          <input
            type="url"
            value={form.githubUrl || ''}
            onChange={(e) => setForm({ ...form, githubUrl: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">LinkedIn URL</label>
          <input
            type="url"
            value={form.linkedinUrl || ''}
            onChange={(e) => setForm({ ...form, linkedinUrl: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1.5">Facebook URL</label>
          <input
            type="url"
            value={form.facebookUrl || ''}
            onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-3.5 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="pt-2 flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-60 cursor-pointer"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : 'Save Profile Settings'}</span>
        </button>
      </div>
    </form>
  );
};
