import React, { useState } from 'react';
import { ExternalLink, ArrowUpRight, Layers } from 'lucide-react';
import { Project } from '../../types/hub';

interface ProjectCard3DProps {
  project: Project;
  onSelect: (project: Project) => void;
}

export const ProjectCard3D: React.FC<ProjectCard3DProps> = ({ project, onSelect }) => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });
  const [imgError, setImgError] = useState(false);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 10,
      ry: (x - 0.5) * 12,
      gx: x * 100,
      gy: y * 100,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const techList = project.technologies || [];

  return (
    <div
      style={{ perspective: '1000px' }}
      className="group relative h-full"
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <article
        style={{
          transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
          transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative flex h-full flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#091124]/90 shadow-lg hover:border-cyan-500/60 hover:shadow-[0_0_32px_-8px_rgba(6,182,212,0.35)]"
      >
        {/* Subtle cursor-tracked specular highlight */}
        <div
          aria-hidden="true"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(56,189,248,0.14), transparent 55%)`,
          }}
          className="pointer-events-none absolute inset-0 z-10 opacity-0 group-hover:opacity-100 transition-opacity duration-200"
        />

        {/* Project Thumbnail */}
        <div
          onClick={() => onSelect(project)}
          className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900 cursor-pointer"
        >
          {project.thumbnailUrl && !imgError ? (
            <img
              src={project.thumbnailUrl}
              alt={`${project.title} showcase preview`}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-slate-900 via-blue-950 to-slate-900 p-6 text-center">
              <Layers className="w-10 h-10 text-cyan-400 mb-3" />
              <span className="font-display text-sm font-semibold text-slate-200">
                {project.title}
              </span>
            </div>
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#030712]/80 via-transparent to-transparent" />
        </div>

        {/* Content Body */}
        <div className="relative z-20 flex flex-1 flex-col p-6">
          {/* Unboxed Metadata (Zero-Pill Rule) */}
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-medium text-blue-600 dark:text-cyan-400">{project.category}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{project.status}</span>
            {project.completionDate && (
              <>
                <span aria-hidden="true">&middot;</span>
                <span className="tabular-nums">{project.completionDate}</span>
              </>
            )}
          </div>

          <h3
            onClick={() => onSelect(project)}
            className="mt-2 font-display text-xl font-bold tracking-tight text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-cyan-300 transition-colors cursor-pointer"
          >
            {project.title}
          </h3>

          <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-2 flex-1">
            {project.shortSummary || project.description}
          </p>

          {/* Clean unboxed tech stack line */}
          {techList.length > 0 && (
            <p className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
              {techList.join(' · ')}
            </p>
          )}

          {/* Action Buttons */}
          <div className="mt-5 flex items-center gap-3">
            <button
              type="button"
              onClick={() => onSelect(project)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg bg-slate-900 dark:bg-blue-600 text-white hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors whitespace-nowrap cursor-pointer"
            >
              <span>Details</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            {project.liveUrl && (
              <a
                href={project.liveUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-cyan-500/60 hover:text-cyan-400 transition-colors whitespace-nowrap"
              >
                <span>Live Demo</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </article>
    </div>
  );
};
