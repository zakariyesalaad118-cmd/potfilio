import React, { useState } from 'react';
import { ShieldCheck, ArrowLeft, LogOut, AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface AdminLoginPageProps {
  onBackToPortfolio: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onBackToPortfolio }) => {
  const { user, isAdmin, authError, signInWithGoogle, logout } = useAuth();
  const [signingIn, setSigningIn] = useState(false);

  const handleLogin = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } catch {
      // Handled by AuthContext
    } finally {
      setSigningIn(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-[#030712] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-8 shadow-2xl">
        <button
          type="button"
          onClick={onBackToPortfolio}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-cyan-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Public Portfolio</span>
        </button>

        <div className="mt-6 flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-cyan-500 flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              MY DIGITAL HUB
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Private Administrator Control Center
            </p>
          </div>
        </div>

        <p className="mt-5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          Sign in with your verified Google administrator account to manage portfolio projects, monitor live websites, review client contracts, and read messages.
        </p>

        {authError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-xs text-rose-600 dark:text-rose-300">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{authError}</span>
          </div>
        )}

        <div className="mt-6 space-y-3">
          {user && !isAdmin ? (
            <button
              type="button"
              onClick={logout}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out ({user.email})</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={signingIn}
              onClick={handleLogin}
              className="w-full inline-flex items-center justify-center gap-3 px-4 py-3 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 disabled:opacity-60 transition-all shadow-lg shadow-blue-500/20 cursor-pointer"
            >
              <span>{signingIn ? 'Authenticating...' : 'Continue with Google'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
