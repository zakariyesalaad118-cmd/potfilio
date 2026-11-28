import React from 'react';
import { Download, Briefcase, GraduationCap, Compass, Target } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { AboutCore3D } from '../../components/three/AboutCore3D';
import { PublicRoute } from '../../components/public/Navbar';

interface AboutPageProps {
  onNavigate: (route: PublicRoute) => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onNavigate }) => {
  const { profileSettings } = useData();

  const sections = [
    {
      icon: Compass,
      title: 'Developer Journey',
      body: profileSettings.journey,
    },
    {
      icon: GraduationCap,
      title: 'Education',
      body: profileSettings.education,
    },
    {
      icon: Briefcase,
      title: 'Experience',
      body: profileSettings.experience,
    },
    {
      icon: Target,
      title: 'Career Goals & Interests',
      body: `${profileSettings.interests || ''} ${profileSettings.careerGoals || ''}`.trim(),
    },
  ];

  return (
    <div className="py-16 lg:py-24 bg-slate-50 dark:bg-[#030712]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Intro Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
              Developer Profile
            </p>
            <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
              {profileSettings.developerName}
            </h1>
            <p className="mt-3 text-base font-medium text-blue-600 dark:text-cyan-400">
              {profileSettings.headline}
            </p>
            <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              {profileSettings.biography}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              {profileSettings.avatarUrl && (
                <div className="flex items-center gap-3 pr-4 border-r border-slate-200 dark:border-slate-800">
                  <img
                    src={profileSettings.avatarUrl}
                    alt={profileSettings.developerName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-full object-cover border border-cyan-500/40"
                  />
                  <div className="text-xs">
                    <p className="font-semibold text-slate-900 dark:text-white">Available for Projects</p>
                    <p className="text-slate-500 dark:text-slate-400">{profileSettings.email}</p>
                  </div>
                </div>
              )}

              {profileSettings.cvUrl && (
                <a
                  href={profileSettings.cvUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  <span>Download CV</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:border-cyan-500/60 transition-colors cursor-pointer"
              >
                Get in Touch
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-[#091124]/80 p-4">
            <AboutCore3D />
          </div>
        </div>

        {/* 4 Structured Cards */}
        <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-6">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <div
                key={sec.title}
                className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124]/90 p-7"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center text-blue-600 dark:text-cyan-400">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
                    {sec.title}
                  </h2>
                </div>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {sec.body || 'Details configurable in Profile Settings.'}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
