import React, { useEffect, useState } from 'react';
import { ArrowLeft, ExternalLink, Github, X, Layers } from 'lucide-react';
import { Project } from '../../types/hub';
import { useData } from '../../context/DataContext';

interface ProjectDetailPageProps {
  project: Project;
  onBack: () => void;
}

export const ProjectDetailPage: React.FC<ProjectDetailPageProps> = ({ project, onBack }) => {
  const { recordProjectView } = useData();
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);

  useEffect(() => {
    recordProjectView(project);
  }, [project.id]);

  const gallery = Array.from(
    new Set(
      [project.thumbnailUrl, ...(project.screenshots || [])].filter(
        (u): u is string => Boolean(u && u.trim())
      )
    )
  );

  return (
    <div className="py-12 lg:py-20 bg-slate-50 dark:bg-[#030712] min-h-[80vh]">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-blue-600 dark:hover:text-cyan-400 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Projects</span>
        </button>

        {/* Header */}
        <div className="mt-6">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-semibold text-blue-600 dark:text-cyan-400">{project.category}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{project.status}</span>
            {project.completionDate && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">Completed {project.completionDate}</span>
              </>
            )}
          </div>

          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
            {project.title}
          </h1>

          {project.shortSummary && (
            <p className="mt-3 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {project.shortSummary}
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl bg-gradient-to-r from-blue-600 to-cyan-500 text-white hover:from-blue-500 hover:to-cyan-400 transition-all"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Launch Live Website</span>
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-xl border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-200 hover:border-cyan-500/60 transition-colors"
              >
                <Github className="w-4 h-4" />
                <span>Source Repository</span>
              </a>
            )}
          </div>
        </div>

        {/* Hero Preview Image */}
        <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-900 shadow-2xl">
          {gallery[0] ? (
            <img
              src={gallery[0]}
              alt={project.title}
              referrerPolicy="no-referrer"
              onClick={() => setLightboxImage(gallery[0])}
              className="w-full max-h-[520px] object-cover cursor-zoom-in"
            />
          ) : (
            <div className="h-80 flex flex-col items-center justify-center text-slate-400">
              <Layers className="w-12 h-12 mb-2 text-cyan-400" />
              <span>{project.title}</span>
            </div>
          )}
        </div>

        {/* Description & Stack */}
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-8">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Architecture &amp; Overview
            </h2>
            <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line">
              {project.description}
            </p>
          </div>

          <div className="lg:col-span-4">
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-6">
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Technology Stack
              </h3>
              <ul className="mt-4 space-y-2.5 text-sm text-slate-600 dark:text-slate-300">
                {(project.technologies || []).map((tech) => (
                  <li
                    key={tech}
                    className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/70 pb-2 last:border-b-0 last:pb-0 font-mono text-xs"
                  >
                    <span>{tech}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Additional Screenshots */}
        {gallery.length > 1 && (
          <div className="mt-14">
            <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-5">
              Interface Screenshots
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {gallery.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setLightboxImage(imgUrl)}
                  className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-900 text-left hover:border-cyan-500/60 transition-colors cursor-zoom-in"
                >
                  <img
                    src={imgUrl}
                    alt={`${project.title} screenshot ${idx + 1}`}
                    referrerPolicy="no-referrer"
                    className="w-full aspect-[4/3] object-cover"
                  />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lightbox Modal */}
      {lightboxImage && (
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4"
        >
          <button
            type="button"
            onClick={() => setLightboxImage(null)}
            aria-label="Close lightbox"
            className="absolute top-5 right-5 p-2 rounded-full bg-slate-800 text-white hover:bg-slate-700"
          >
            <X className="w-5 h-5" />
          </button>
          <img
            src={lightboxImage}
            alt={project.title}
            referrerPolicy="no-referrer"
            className="max-h-[88vh] max-w-[92vw] rounded-xl object-contain"
          />
        </div>
      )}
    </div>
  );
};
