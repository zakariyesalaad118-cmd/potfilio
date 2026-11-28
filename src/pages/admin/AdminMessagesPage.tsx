import React, { useMemo, useState } from 'react';
import { Mail, MailOpen, Search, Trash2, Inbox } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useToast } from '../../context/ToastContext';
import { ContactMessage } from '../../types/hub';

export const AdminMessagesPage: React.FC = () => {
  const { messages, toggleMessageStatus, removeMessage } = useData();
  const { notify, confirm } = useToast();

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return messages.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q)
      );
    });
  }, [messages, search, filter]);

  const handleSelectMessage = async (msg: ContactMessage) => {
    setSelected(msg);
    if (msg.status === 'unread') {
      await toggleMessageStatus(msg);
    }
  };

  const handleDelete = async (msg: ContactMessage) => {
    const ok = await confirm({
      title: 'Delete this message?',
      message: `Remove inquiry from ${msg.name} (${msg.email}) permanently.`,
      confirmLabel: 'Delete Message',
      destructive: true,
    });
    if (!ok) return;
    await removeMessage(msg.id);
    if (selected?.id === msg.id) setSelected(null);
    notify('Message deleted', 'success');
  };

  const activeMessage = selected
    ? messages.find((m) => m.id === selected.id) || selected
    : null;

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search sender, subject, message..."
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] pl-10 pr-4 py-2 text-sm text-slate-900 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-[#091124] border border-slate-200 dark:border-slate-800">
          {(['all', 'unread', 'read'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg capitalize cursor-pointer ${
                filter === status
                  ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Split Inbox View */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[460px]">
        <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] overflow-hidden flex flex-col">
          {filtered.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center">
              <Inbox className="w-9 h-9 text-slate-400 mb-3" />
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                No messages in this view
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/70 overflow-y-auto max-h-[540px]">
              {filtered.map((msg) => {
                const isSelected = activeMessage?.id === msg.id;
                return (
                  <button
                    key={msg.id}
                    type="button"
                    onClick={() => handleSelectMessage(msg)}
                    className={`w-full text-left p-4 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-blue-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-sm truncate ${
                          msg.status === 'unread'
                            ? 'font-bold text-slate-900 dark:text-white'
                            : 'font-medium text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {msg.name}
                      </span>
                      <span className="text-xs text-slate-400 tabular-nums shrink-0">
                        {msg.createdAt.toLocaleDateString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs font-semibold text-blue-600 dark:text-cyan-400 truncate">
                      {msg.subject}
                    </p>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                      {msg.message}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6 sm:p-8 flex flex-col">
          {activeMessage ? (
            <>
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {activeMessage.subject}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                    From <span className="font-semibold">{activeMessage.name}</span> &middot;{' '}
                    <a
                      href={`mailto:${activeMessage.email}`}
                      className="text-blue-600 dark:text-cyan-400 hover:underline"
                    >
                      {activeMessage.email}
                    </a>
                  </p>
                  <p className="mt-1 text-xs text-slate-400 tabular-nums">
                    Received {activeMessage.createdAt.toLocaleString()}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleMessageStatus(activeMessage)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 hover:border-cyan-500 cursor-pointer"
                  >
                    {activeMessage.status === 'unread' ? (
                      <>
                        <MailOpen className="w-3.5 h-3.5" />
                        <span>Mark Read</span>
                      </>
                    ) : (
                      <>
                        <Mail className="w-3.5 h-3.5" />
                        <span>Mark Unread</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(activeMessage)}
                    className="p-2 rounded-xl text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    aria-label="Delete message"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-6 flex-1 text-sm leading-relaxed text-slate-700 dark:text-slate-200 whitespace-pre-line">
                {activeMessage.message}
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400">
              <Mail className="w-10 h-10 mb-3 text-slate-400" />
              <p className="text-sm font-medium">Select a message to inspect sender details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
