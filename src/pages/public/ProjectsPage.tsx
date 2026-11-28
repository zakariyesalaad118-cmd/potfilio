import React, { useMemo, useState } from 'react';
import { Search, FolderOpen } from 'lucide-react';
import { useData } from '../../context/DataContext';
import { Project, ProjectCategory } from '../../types/hub';
import { ProjectCard3D } from '../../components/public/ProjectCard3D';

const CATEGORIES: Array<'All Projects' | ProjectCategory> = [
  'All Projects',
  'Business Websites',
  'Management Systems',
  'E-commerce',
  'Education Systems',
  'Travel Websites',
  'Personal Projects',
];

interface ProjectsPageProps {
  onSelectProject: (project: Project) => void;
}

export const ProjectsPage: React.FC<ProjectsPageProps> = ({ onSelectProject }) => {
  const { projects, loadingPublic } = useData();
  const [selectedCategory, setSelectedCategory] = useState<'All Projects' | ProjectCategory>('All Projects');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const catMatch = selectedCategory === 'All Projects' || p.category === selectedCategory;
      if (!catMatch) return false;
      if (!q) return true;
      const inTitle = p.title.toLowerCase().includes(q);
      const inDesc = p.description.toLowerCase().includes(q);
      const inTech = (p.technologies || []).some((t) => t.toLowerCase().includes(q));
      return inTitle || inDesc || inTech;
    });
  }, [projects, selectedCategory, searchQuery]);

  return (
    <div className="py-16 lg:py-24 bg-slate-50 dark:bg-[#030712] min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
              Project Showcase
            </p>
            <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
              Digital Systems &amp; Websites
            </h1>
            <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-2xl">
              Explore production web platforms, enterprise management software, e-commerce stores, and interactive applications.
            </p>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search title or technology..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-cyan-500"
            />
          </div>
        </div>

        {/* Interactive Category Filter Bar */}
        <div className="flex flex-wrap items-center gap-1.5 p-1.5 rounded-xl bg-slate-200/70 dark:bg-[#091124] border border-slate-200 dark:border-slate-800 mb-10">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-blue-600 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {loadingPublic ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-96 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-14 text-center">
            <FolderOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
            <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              No matching projects found
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Try clearing your search term or switching the project category filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All Projects');
                setSearchQuery('');
              }}
              className="mt-5 px-4 py-2 text-xs font-semibold rounded-lg bg-blue-600 text-white hover:bg-blue-500 transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {filtered.map((project) => (
              <ProjectCard3D
                key={project.id}
                project={project}
                onSelect={onSelectProject}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
