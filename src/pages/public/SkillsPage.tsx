import React, { useEffect, useState } from 'react';
import { useData } from '../../context/DataContext';
import { SkillsShowcase3D } from '../../components/three/SkillsShowcase3D';
import { Skill } from '../../types/hub';

export const SkillsPage: React.FC = () => {
  const { skills } = useData();
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);

  useEffect(() => {
    if (!selectedSkill && skills.length > 0) {
      setSelectedSkill(skills[0]);
    }
  }, [skills, selectedSkill]);

  const activeSkill = selectedSkill || skills[0];

  return (
    <div className="py-16 lg:py-24 bg-slate-50 dark:bg-[#030712] min-h-[80vh]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-12">
          <p className="text-xs font-semibold text-blue-600 dark:text-cyan-400">
            Technical Capabilities
          </p>
          <h1 className="mt-1 font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
            Interactive 3D Skills Matrix
          </h1>
          <p className="mt-3 text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Select any orbiting technology node or card below to inspect production experience and stack proficiency.
          </p>
        </div>

        {/* 3D Orbital Stage + Active Skill Detail */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch mb-14">
          <div className="lg:col-span-8">
            <SkillsShowcase3D
              skills={skills}
              selectedSkillId={activeSkill?.id || ''}
              onSelectSkill={(sk) => setSelectedSkill(sk)}
            />
          </div>

          <div className="lg:col-span-4 flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] p-7">
            {activeSkill ? (
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    {activeSkill.category}
                  </span>
                  <span className="font-mono text-sm font-bold text-blue-600 dark:text-cyan-400 tabular-nums">
                    {activeSkill.proficiency}%
                  </span>
                </div>
                <h2 className="mt-2 font-display text-3xl font-bold text-slate-900 dark:text-white">
                  {activeSkill.name}
                </h2>
                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {activeSkill.description || 'Core engineering technology across full-stack platforms.'}
                </p>

                <div className="mt-6">
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <span>Proficiency Index</span>
                    <span className="tabular-nums">{activeSkill.yearsExperience || 3}+ years</span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${activeSkill.proficiency}%`,
                        backgroundColor: activeSkill.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ) : null}

            <div className="mt-8 pt-6 border-t border-slate-200 dark:border-slate-800 grid grid-cols-2 gap-4 text-xs">
              <div>
                <p className="text-slate-500 dark:text-slate-400">Stack Size</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {skills.length} Core Tools
                </p>
              </div>
              <div>
                <p className="text-slate-500 dark:text-slate-400">Average Mastery</p>
                <p className="mt-1 font-display text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {skills.length
                    ? Math.round(
                        skills.reduce((acc, s) => acc + s.proficiency, 0) / skills.length
                      )
                    : 0}
                  %
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* All Skills Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {skills.map((skill) => {
            const isSelected = activeSkill?.id === skill.id;
            return (
              <button
                key={skill.id}
                type="button"
                onClick={() => setSelectedSkill(skill)}
                className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-cyan-500 bg-white dark:bg-[#0d1936] shadow-lg shadow-cyan-500/10'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#091124] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-3 h-3 rounded-sm shrink-0"
                      style={{ backgroundColor: skill.color }}
                    />
                    <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
                      {skill.name}
                    </h3>
                  </div>
                  <span className="font-mono text-xs font-semibold text-blue-600 dark:text-cyan-400 tabular-nums">
                    {skill.proficiency}%
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  {skill.category} &middot; {skill.yearsExperience || 2}+ yrs
                </p>
                <div className="mt-3.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${skill.proficiency}%`,
                      backgroundColor: skill.color,
                    }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
