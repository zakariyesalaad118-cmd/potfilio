import React from 'react';
import { Sun, Moon, Github, Linkedin, Mail } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useData } from '../../context/DataContext';
import { PublicRoute } from './Navbar';

interface FooterProps {
  onNavigate: (route: PublicRoute) => void;
  onOpenAdmin: () => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate, onOpenAdmin }) => {
  const { theme, toggleTheme } = useTheme();
  const { websiteSettings, profileSettings } = useData();

  return (
    <footer className="border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#020617] py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-8">
          <div>
            <p className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {websiteSettings.siteTitle || 'MY DIGITAL HUB'}
            </p>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {websiteSettings.tagline || 'One Place. All My Digital Projects.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-6 text-sm text-slate-600 dark:text-slate-400">
            <button type="button" onClick={() => onNavigate('home')} className="hover:text-blue-500 transition-colors cursor-pointer">
              Home
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-blue-500 transition-colors cursor-pointer">
              About
            </button>
            <button type="button" onClick={() => onNavigate('projects')} className="hover:text-blue-500 transition-colors cursor-pointer">
              Projects
            </button>
            <button type="button" onClick={() => onNavigate('skills')} className="hover:text-blue-500 transition-colors cursor-pointer">
              Skills
            </button>
            <button type="button" onClick={() => onNavigate('contact')} className="hover:text-blue-500 transition-colors cursor-pointer">
              Contact
            </button>
            <button type="button" onClick={onOpenAdmin} className="hover:text-blue-500 transition-colors cursor-pointer">
              Admin Portal
            </button>
          </div>

          <div className="flex items-center gap-3">
            {profileSettings.githubUrl && (
              <a
                href={profileSettings.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="GitHub"
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors"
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
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors"
              >
                <Linkedin className="w-4 h-4" />
              </a>
            )}
            <a
              href={`mailto:${profileSettings.email}`}
              aria-label="Email"
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-cyan-500/50 hover:text-cyan-400 transition-colors"
            >
              <Mail className="w-4 h-4" />
            </a>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 hover:border-blue-500/50 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-blue-600" />}
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200/80 dark:border-slate-800/80 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-500">
          <p>&copy; {new Date().getFullYear()} {profileSettings.developerName}. All rights reserved.</p>
          <p>{websiteSettings.siteTitle || 'MY DIGITAL HUB'} &middot; Portfolio &amp; Control Center</p>
        </div>
      </div>
    </footer>
  );
};
