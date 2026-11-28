import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ArrowRight, Code2, Globe, Layers, Mail, Sun, Moon } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { useTheme } from '../../context/ThemeContext';
import { HeroScene3D } from '../../components/three/HeroScene3D';
import { ProjectCard3D } from '../../components/public/ProjectCard3D';
import { Project } from '../../types/hub';
import { PublicRoute } from '../../components/public/Navbar';

interface HomePageProps {
  onNavigate: (route: PublicRoute) => void;
  onSelectProject: (project: Project) => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigate, onSelectProject }) => {
  const { projects, skills, profileSettings, websiteSettings } = useData();
  const { theme, toggleTheme } = useTheme();
  const heroTextRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!heroTextRef.current) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.1,
        ease: 'power3.out',
      });
    }, heroTextRef);
    return () => ctx.revert();
  }, []);

  const featuredProjects = projects.filter((p) => p.featured).slice(0, 6);
  const displayProjects = featuredProjects.length > 0 ? featuredProjects : projects.slice(0, 6);
  const topSkills = skills.slice(0, 6);
  const uniqueCategories = new Set(projects.map((p) => p.category)).size;

  return (
    <div className="w-full">
      {/* 1. Immersive 3D Hero Section */}
      <section className="relative min-h-[640px] lg:min-h-[720px] flex items-center overflow-hidden border-b border-slate-200/70 dark:border-slate-800/70">
        <HeroScene3D />

        {/* Subtle legibility gradient scrim (bottom-up on mobile, left-to-right on desktop) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-50/92 via-slate-50/78 to-slate-50/30 sm:bg-gradient-to-r sm:from-slate-50/95 sm:via-slate-50/75 sm:to-transparent dark:from-[#030712]/92 dark:via-[#030712]/72 dark:to-[#030712]/25 sm:dark:via-[#030712]/65 sm:dark:to-transparent"
        />

        <div ref={heroTextRef} className="relative z-10 mx-auto max-w-7xl w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-2xl">
            <div className="hero-stagger flex items-center gap-4 mb-6">
              {profileSettings.avatarUrl && (
                <img
                  src={profileSettings.avatarUrl}
                  alt={profileSettings.developerName}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover border-2 border-cyan-400/60 shadow-lg"
                />
              )}
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-white">
                  {profileSettings.developerName}
                </p>
                <p className="text-xs text-slate-600 dark:text-cyan-400 font-medium">
                  {websiteSettings.tagline || 'One Place. All My Digital Projects.'}
                </p>
              </div>
            </div>

            <h1 className="hero-stagger font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white leading-[1.08]">
              BUILDING DIGITAL EXPERIENCES
            </h1>

            <p className="hero-stagger mt-4 text-base sm:text-lg font-medium text-blue-600 dark:text-cyan-400">
              {profileSettings.headline || 'Full Stack Developer | Creative Developer | Digital Solutions'}
            </p>

            <p className="hero-stagger mt-4 text-base leading-relaxed text-slate-700 dark:text-slate-300 max-w-xl">
              {profileSettings.biography}
            </p>

            <div className="hero-stagger mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onNavigate('projects')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/25 hover:from-blue-500 hover:to-cyan-400 transition-all cursor-pointer whitespace-nowrap"
              >
                <span>EXPLORE MY PROJECTS</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => onNavigate('contact')}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 text-slate-900 dark:text-white hover:border-cyan-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Mail className="w-4 h-4 text-cyan-500" />
                <span>CONTACT ME</span>
              </button>

              <button
                type="button"
                onClick={toggleTheme}
                aria-label="Toggle theme"
                className="inline-flex items-center gap-2 px-3.5 py-3 text-xs font-medium rounded-xl border border-slate-300 dark:border-slate-700 bg-white/85 dark:bg-slate-900/85 text-slate-700 dark:text-slate-300 hover:border-blue-400 transition-colors cursor-pointer"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4 text-amber-400" />
                ) : (
                  <Moon className="w-4 h-4 text-blue-600" />
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Key Statistics Strip (Full-Width Row Below Hero Split) */}
      <section className="border-b border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#060d1f]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 dark:divide-slate-800">
            <div className="pt-2 lg:pt-0 lg:pr-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Published Systems</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {projects.length}
              </p>
            </div>
            <div className="pt-2 lg:pt-0 lg:px-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Core Technologies</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {skills.length}
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:px-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Solution Domains</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                {uniqueCategories}
              </p>
            </div>
            <div className="pt-4 lg:pt-0 lg:pl-6">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Years Engineering</p>
              <p className="mt-1 font-display text-3xl font-bold text-slate-900 dark:text-white tabular-nums">
                5+
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Featured 3D Project Showcase */}
      <section className="py-20 bg-slate-50 dark:bg-[#030712]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
            <div>
              <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400 tracking-wide">
                Selected Work
              </p>
              <h2 className="mt-1 font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
                Featured Digital Platforms
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 max-w-xl">
                Interactive production software engineered for travel, education, warehouse logistics, e-commerce, and personal productivity.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('projects')}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 dark:text-cyan-400 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View all projects</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayProjects.map((project) => (
              <ProjectCard3D
                key={project.id}
                project={project}
                onSelect={onSelectProject}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Skills & Architecture Overview */}
      <section className="py-20 border-t border-slate-200 dark:border-slate-800/80 bg-white dark:bg-[#050b1a]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5">
              <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
                Technology Stack
              </p>
              <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
                Full-Stack Precision from 3D UI to Relational Data
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Every system in My Digital Hub is built around responsive React interfaces, resilient Node.js and Express APIs, structured databases, and automated monitoring.
              </p>

              <div className="mt-8 grid grid-cols-3 gap-4 border-t border-slate-200 dark:border-slate-800 pt-6">
                <div>
                  <Code2 className="w-5 h-5 text-cyan-500 mb-2" />
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">3D &amp; React</p>
                </div>
                <div>
                  <Layers className="w-5 h-5 text-blue-500 mb-2" />
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">Node &amp; Express</p>
                </div>
                <div>
                  <Globe className="w-5 h-5 text-violet-500 mb-2" />
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">Live Uptime</p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('skills')}
                className="mt-8 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-900 dark:text-white hover:border-cyan-500/60 transition-colors cursor-pointer"
              >
                <span>Explore 3D Skills Matrix</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="lg:col-span-7 space-y-4">
              {topSkills.map((skill) => (
                <div
                  key={skill.id}
                  className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091124] p-4"
                >
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-3">
                      <span
                        className="w-2.5 h-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: skill.color }}
                      />
                      <span className="font-semibold text-slate-900 dark:text-white">{skill.name}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        &middot; {skill.category}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-700 dark:text-cyan-400 tabular-nums">
                      {skill.proficiency}%
                    </span>
                  </div>
                  <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${skill.proficiency}%`,
                        backgroundColor: skill.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
