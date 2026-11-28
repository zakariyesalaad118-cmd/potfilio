import React, { useState } from 'react';
import { Send, Mail, Phone, MessageSquare, Github, Linkedin, Facebook, CheckCircle2 } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { ContactNetwork3D } from '../../components/three/ContactNetwork3D';

export const ContactPage: React.FC = () => {
  const { profileSettings, submitContactMessage } = useData();
  const { notify } = useToast();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      notify('Please fill in all fields', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({ name, email, subject, message });
      setSent(true);
      setName('');
      setEmail('');
      setSubject('');
      setMessage('');
      notify('Message sent', 'success', 'Your inquiry has been delivered to the inbox.');
    } catch (err) {
      notify(
        'Delivery failed',
        'error',
        err instanceof Error ? err.message : 'Unable to send message right now.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappHref = profileSettings.whatsapp
    ? `https://wa.me/${profileSettings.whatsapp.replace(/[^0-9]/g, '')}`
    : '';

  return (
    <div className="py-16 lg:py-24 bg-slate-50 dark:bg-[#030712] min-h-[80vh]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
            Start a Conversation
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
            Contact &amp; Project Inquiries
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Have a web platform, management system, or custom software product in mind? Send a message directly into the hub inbox.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left: 3D Telemetry + Direct Channels */}
          <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] overflow-hidden">
            <div className="h-64 sm:h-72 border-b border-slate-200 dark:border-slate-800 bg-slate-950/95">
              <ContactNetwork3D />
            </div>

            <div className="p-7 space-y-5">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                  Direct Channels
                </h2>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Reach out directly via email, WhatsApp, or social platforms.
                </p>
              </div>

              <div className="space-y-3 text-sm">
                <a
                  href={`mailto:${profileSettings.email}`}
                  className="flex items-center gap-3 text-slate-700 dark:text-slate-200 hover:text-cyan-400 transition-colors"
                >
                  <Mail className="w-4 h-4 text-cyan-500 shrink-0" />
                  <span>{profileSettings.email}</span>
                </a>

                {profileSettings.phone && (
                  <a
                    href={`tel:${profileSettings.phone}`}
                    className="flex items-center gap-3 text-slate-700 dark:text-slate-200 hover:text-cyan-400 transition-colors"
                  >
                    <Phone className="w-4 h-4 text-blue-500 shrink-0" />
                    <span>{profileSettings.phone}</span>
                  </a>
                )}

                {whatsappHref && (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-3 text-slate-700 dark:text-slate-200 hover:text-emerald-400 transition-colors"
                  >
                    <MessageSquare className="w-4 h-4 text-emerald-500 shrink-0" />
                    <span>WhatsApp Chat ({profileSettings.whatsapp})</span>
                  </a>
                )}
              </div>

              <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center gap-3">
                {profileSettings.githubUrl && (
                  <a
                    href={profileSettings.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="GitHub"
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400 hover:text-cyan-400 transition-colors"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                )}
                {profileSettings.linkedinUrl && (
                  <a
                    href={profileSettings.linkedinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="LinkedIn"
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400 hover:text-cyan-400 transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                )}
                {profileSettings.facebookUrl && (
                  <a
                    href={profileSettings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-cyan-400 hover:text-cyan-400 transition-colors"
                  >
                    <Facebook className="w-4 h-4" />
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-7 sm:p-10">
            {sent ? (
              <div className="flex flex-col items-center justify-center text-center py-16">
                <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
                  <CheckCircle2 className="w-7 h-7" />
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
                  Message Received
                </h2>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-md">
                  Thank you for reaching out. Your message is stored securely and will be reviewed shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="mt-6 px-5 py-2.5 text-sm font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="John Doe"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      maxLength={200}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={200}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="New website or management system project"
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                    Project Details &amp; Message
                  </label>
                  <textarea
                    required
                    rows={6}
                    maxLength={4000}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell me about your goals, timeline, and required features..."
                    className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#040816] px-4 py-3 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all resize-y"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center justify-center gap-2 w-full sm:w-auto px-7 py-3.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 disabled:opacity-60 transition-all cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Sending Message...' : 'Send Message'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
