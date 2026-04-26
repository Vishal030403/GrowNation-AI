import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { buildPersonaJobsForProfile, type PersonaId, type UserProfile } from '@/src/data/careerData';
import { useGuidedFlow } from '@/src/context/GuidedFlowContext';
import { useEffect, useMemo, useRef, useState } from 'react';
import { postJobSimulation, postSkillGap, postUpskillPath, type JobSimulationResponse, type SkillGapResponse, type UpskillPathResponse } from '@/src/lib/aiClient';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';

export function JobMatches({ profile, selectedPersona }: { profile: UserProfile; selectedPersona: PersonaId }) {
  const { isGuidedMode, currentStep } = useGuidedFlow();
  const topMatchesRef = useRef<HTMLDivElement | null>(null);
  const jobs = buildPersonaJobsForProfile(profile, selectedPersona, 5);
  const [expandedJobId, setExpandedJobId] = useState<number | null>(null);
  const [simulations, setSimulations] = useState<Record<number, JobSimulationResponse>>({});
  const [skillGaps, setSkillGaps] = useState<Record<number, SkillGapResponse>>({});
  const [upskillPaths, setUpskillPaths] = useState<Record<number, UpskillPathResponse>>({});
  const [loadingState, setLoadingState] = useState<Record<number, { simulate?: boolean; gap?: boolean; upskill?: boolean }>>({});
  const [errors, setErrors] = useState<Record<number, string>>({});
  const [isPageLoading, setIsPageLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<'mobile' | 'adjacent' | 'upskill'>('mobile');
  const { isOnline } = useNetworkStatus();
  const mobileRepairDemand = jobs.filter((job) => job.requiresMobileRepairWorker).length;
  const upskillDemand = jobs.filter((job) => job.match < 70).length;
  const adjacentDemand = jobs.length - mobileRepairDemand;
  const filteredJobs = useMemo(() => {
    if (activeFilter === 'mobile') {
      return jobs.filter((job) => job.requiresMobileRepairWorker);
    }
    if (activeFilter === 'adjacent') {
      return jobs.filter((job) => !job.requiresMobileRepairWorker);
    }
    return jobs.filter((job) => job.match < 70);
  }, [activeFilter, jobs]);
  const avgMatch = filteredJobs.length
    ? Math.round(filteredJobs.reduce((total, job) => total + job.match, 0) / filteredJobs.length)
    : 0;
  const userSkills = useMemo(
    () =>
      Array.from(
        new Set([
          ...profile.skillScores.map((skill) => skill.name),
          ...profile.skillClusters.flatMap((cluster) => cluster.tags),
          ...profile.strengths,
        ]),
      ),
    [profile],
  );

  const toFeasibility = (match: number) => {
    if (match >= 80) return 'High';
    if (match >= 70) return 'Medium';
    return 'Low';
  };

  useEffect(() => {
    if (!isGuidedMode || currentStep !== 3 || !topMatchesRef.current) return;
    topMatchesRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isGuidedMode, currentStep]);

  useEffect(() => {
    const timer = window.setTimeout(() => setIsPageLoading(false), 450);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (isPageLoading) return;
    const focusRole = localStorage.getItem('gotskilled.jobs.focusRole');
    if (!focusRole) return;
    const matchedJob = jobs.find((job) => job.title.toLowerCase() === focusRole.toLowerCase());
    if (!matchedJob) {
      localStorage.removeItem('gotskilled.jobs.focusRole');
      return;
    }
    setActiveFilter(matchedJob.requiresMobileRepairWorker ? 'mobile' : (matchedJob.match < 70 ? 'upskill' : 'adjacent'));
    setExpandedJobId(matchedJob.id);
    void fetchSkillGap(matchedJob);
    void fetchUpskillPath(matchedJob);
    topMatchesRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    localStorage.removeItem('gotskilled.jobs.focusRole');
  }, [isPageLoading, jobs]);

  useEffect(() => {
    const cachedSimulations = localStorage.getItem('gotskilled.jobs.simulations');
    const cachedSkillGaps = localStorage.getItem('gotskilled.jobs.skillGaps');
    const cachedUpskill = localStorage.getItem('gotskilled.jobs.upskill');
    if (cachedSimulations) setSimulations(JSON.parse(cachedSimulations) as Record<number, JobSimulationResponse>);
    if (cachedSkillGaps) setSkillGaps(JSON.parse(cachedSkillGaps) as Record<number, SkillGapResponse>);
    if (cachedUpskill) setUpskillPaths(JSON.parse(cachedUpskill) as Record<number, UpskillPathResponse>);
  }, []);

  useEffect(() => {
    localStorage.setItem('gotskilled.jobs.simulations', JSON.stringify(simulations));
  }, [simulations]);

  useEffect(() => {
    localStorage.setItem('gotskilled.jobs.skillGaps', JSON.stringify(skillGaps));
  }, [skillGaps]);

  useEffect(() => {
    localStorage.setItem('gotskilled.jobs.upskill', JSON.stringify(upskillPaths));
  }, [upskillPaths]);

  const setJobLoading = (jobId: number, key: 'simulate' | 'gap' | 'upskill', isLoading: boolean) => {
    setLoadingState((current) => ({
      ...current,
      [jobId]: {
        ...(current[jobId] ?? {}),
        [key]: isLoading,
      },
    }));
  };

  const clearJobError = (jobId: number) => {
    setErrors((current) => {
      if (!(jobId in current)) return current;
      const next = { ...current };
      delete next[jobId];
      return next;
    });
  };

  const setJobError = (jobId: number, error: string) => {
    setErrors((current) => ({ ...current, [jobId]: error }));
  };

  const fetchSkillGap = async (job: (typeof jobs)[number]) => {
    if (skillGaps[job.id]) return;
    if (!isOnline) {
      setJobError(job.id, 'You are offline. Showing saved job insights.');
      return;
    }
    setJobLoading(job.id, 'gap', true);
    try {
      clearJobError(job.id);
      const result = await postSkillGap({
        job_id: job.id,
        job_title: job.title,
        user_skills: userSkills,
        required_skills: job.requiredSkills,
      });
      setSkillGaps((current) => ({ ...current, [job.id]: result }));
    } catch {
      setJobError(job.id, 'Could not load skill gap right now.');
    } finally {
      setJobLoading(job.id, 'gap', false);
    }
  };

  const fetchUpskillPath = async (job: (typeof jobs)[number]) => {
    if (upskillPaths[job.id]) return;
    if (!isOnline) {
      setJobError(job.id, 'You are offline. Showing saved job insights.');
      return;
    }
    setJobLoading(job.id, 'upskill', true);
    try {
      clearJobError(job.id);
      const result = await postUpskillPath({
        job_id: job.id,
        job_title: job.title,
        user_skills: userSkills,
        required_skills: job.requiredSkills,
      });
      setUpskillPaths((current) => ({ ...current, [job.id]: result }));
    } catch {
      setJobError(job.id, 'Could not build upskill path right now.');
    } finally {
      setJobLoading(job.id, 'upskill', false);
    }
  };

  const handleSimulate = async (job: (typeof jobs)[number]) => {
    setExpandedJobId(job.id);
    if (!isOnline) {
      setJobError(job.id, 'You are offline. AI simulation is unavailable.');
      return;
    }
    setJobLoading(job.id, 'simulate', true);
    try {
      clearJobError(job.id);
      const result = await postJobSimulation({
        job_id: job.id,
        job_title: job.title,
        user_skills: userSkills,
        required_skills: job.requiredSkills,
      });
      setSimulations((current) => ({ ...current, [job.id]: result }));
    } catch {
      setJobError(job.id, 'Could not run application simulation.');
    } finally {
      setJobLoading(job.id, 'simulate', false);
    }
  };

  const toggleExpandedCard = (job: (typeof jobs)[number]) => {
    const nextId = expandedJobId === job.id ? null : job.id;
    setExpandedJobId(nextId);
    if (nextId === job.id) {
      void fetchSkillGap(job);
      void fetchUpskillPath(job);
    }
  };

  return (
    <div className="flex flex-col min-h-screen pt-20 px-4 pb-24 max-w-7xl mx-auto space-y-8">
      <motion.section 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-8 rounded-3xl bg-gradient-to-br from-secondary-container/10 to-violet-100 border border-secondary-container/20 shadow-sm flex flex-col md:flex-row md:items-center md:justify-between gap-6"
      >
        <div className="space-y-2">
          <div className="flex items-center gap-2 mb-3">
            <span className="material-symbols-outlined text-secondary" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
            <span className="text-[11px] font-black text-secondary uppercase tracking-[0.2em]">AI Recommendation</span>
          </div>
          <h3 className="text-3xl font-bold text-primary mb-1">{filteredJobs.length} Matches Found</h3>
          <p className="text-[16px] text-on-surface-variant font-medium">
            Profile match built for {profile.name} ({profile.currentRole}). {mobileRepairDemand} roles directly require technical repair experience.
          </p>
        </div>
        <div className="bg-white/70 px-6 py-4 rounded-2xl border border-white text-primary">
          <p className="text-[11px] uppercase tracking-[0.2em] font-black opacity-60">Average Match</p>
          <p className="text-3xl font-black">{avgMatch}%</p>
        </div>
      </motion.section>

      <section className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <h2 className="text-2xl font-bold">Discover Jobs</h2>
          <p className="text-secondary text-sm font-bold">Upskilling suggestion appears below 70% match.</p>
        </div>
        
        <div className="flex overflow-x-auto lg:overflow-visible gap-4 pb-2 no-scrollbar">
          {[
            { id: 'mobile', label: `Mobile Repair Required (${mobileRepairDemand})`, icon: 'build' },
            { id: 'adjacent', label: `Adj. Technical Roles (${adjacentDemand})`, icon: 'memory' },
            { id: 'upskill', label: `Upskilling Path Enabled (${upskillDemand})`, icon: 'school' },
          ].map((filter) => (
            <button 
              key={filter.id}
              onClick={() => setActiveFilter(filter.id as 'mobile' | 'adjacent' | 'upskill')}
              className={cn(
                "flex-shrink-0 px-6 py-3 rounded-2xl flex items-center gap-3 shadow-sm border-2 transition-all hover:border-secondary/30",
                activeFilter === filter.id
                  ? "bg-secondary text-white border-transparent shadow-md" 
                  : "bg-white border-slate-100 text-on-surface font-black text-sm uppercase tracking-wider"
              )}
            >
              <span className="material-symbols-outlined text-[20px]">{filter.icon}</span>
                <span>{filter.label}</span>
            </button>
          ))}
        </div>
        {!isOnline && <p className="text-sm text-amber-700 font-semibold px-2">Offline mode: live AI actions are disabled.</p>}
      </section>

      <div
        ref={topMatchesRef}
        className={cn(
          'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 rounded-[36px] transition-all',
          isGuidedMode && currentStep === 3 ? 'ring-4 ring-secondary/30 shadow-[0_0_0_10px_rgba(75,65,225,0.08)]' : '',
        )}
      >
        {isPageLoading
          ? Array.from({ length: 6 }).map((_, idx) => (
              <article key={`job-skeleton-${idx}`} className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm space-y-4">
                <Skeleton className="h-5 w-32" />
                <Skeleton className="h-7 w-56" />
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-14 w-full" />
              </article>
            ))
          : filteredJobs.map((job, i) => (
          <motion.article 
            key={job.id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            onClick={() => toggleExpandedCard(job)}
            className="bg-white rounded-3xl p-8 border border-slate-200 shadow-sm relative overflow-hidden group flex flex-col justify-between hover:shadow-xl hover:-translate-y-1 transition-all cursor-pointer"
          >
            <div className="absolute top-0 right-0 w-40 h-40 bg-gradient-to-bl from-violet-50 to-transparent -mr-16 -mt-16 rounded-full opacity-0 group-hover:opacity-100 transition-opacity" />
            
            <div className="relative z-10 flex flex-col gap-6">
              <div className="flex justify-between items-start">
                <div className="space-y-3">
                  <span className={cn(
                    "px-3 py-1 text-[10px] font-black rounded-lg uppercase tracking-[0.1em]",
                    toFeasibility(job.match) === 'High' ? 'bg-green-100 text-green-700' :
                    toFeasibility(job.match) === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                    'bg-red-100 text-red-700'
                  )}>
                    {toFeasibility(job.match)} Feasibility
                  </span>
                  <h3 className="text-2xl font-bold text-primary group-hover:text-secondary transition-colors">{job.title}</h3>
                  <p className="text-sm text-on-surface-variant font-bold">{job.company} • {job.location}</p>
                </div>
                
                <div className="flex flex-col items-end">
                  <div className="w-16 h-16 rounded-full border-4 border-slate-50 flex items-center justify-center relative shadow-inner">
                    <svg className="absolute inset-0 w-full h-full -rotate-90">
                      <circle
                        className={cn(job.match < 70 ? 'text-red-400' : 'text-secondary')}
                        cx="32" cy="32" r="28" 
                        fill="none" 
                        stroke="currentColor" 
                        strokeWidth="5" 
                        strokeDasharray="176" 
                        strokeDashoffset={176 - (176 * (job.match/100))}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className={cn('text-sm font-black', job.match < 70 ? 'text-red-500' : 'text-secondary')}>{job.match}%</span>
                  </div>
                  <span className="text-[10px] font-black text-on-surface-variant mt-2 tracking-[0.2em] uppercase">Match</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 font-public-sans">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Expected Income</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-black text-primary">{job.income}</span>
                    <span className="text-[11px] text-on-surface-variant font-bold opacity-60">/yr</span>
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-1">Growth Trend</p>
                  <div className={cn(
                    "flex items-center gap-1 font-black",
                    job.growth.startsWith('+') ? "text-green-600" : "text-red-500"
                  )}>
                    <span className="material-symbols-outlined text-xl">{job.growth.startsWith('+') ? 'trending_up' : 'trending_down'}</span>
                    <span className="text-2xl">{job.growth}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {job.requiredSkills.map(tag => (
                  <span key={tag} className="px-4 py-2 bg-violet-50/50 text-secondary border border-secondary/10 rounded-2xl text-[12px] font-bold hover:bg-white hover:border-secondary transition-all">
                    {tag}
                  </span>
                ))}
                {job.requiresMobileRepairWorker && (
                  <span className="px-4 py-2 bg-green-50 text-green-700 border border-green-100 rounded-2xl text-[12px] font-bold">
                    Mobile Repair Background Required
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={(event) => {
                event.stopPropagation();
                void handleSimulate(job);
              }}
              className={cn(
                "w-full h-16 rounded-2xl font-black text-sm uppercase tracking-widest transition-all active:scale-[0.98] mt-8",
                job.match >= 80 ? 'bg-secondary text-white shadow-xl shadow-secondary/20 hover:bg-secondary/90' :
                job.match >= 70 ? 'border-2 border-secondary text-secondary shadow-none bg-transparent hover:bg-secondary/5' :
                'bg-surface-container-highest text-on-surface-variant shadow-none border border-slate-200'
              )}
            >
              Simulate Application
            </button>

            {expandedJobId === job.id && (
              <div className="mt-5 space-y-4" onClick={(event) => event.stopPropagation()}>
                {(loadingState[job.id]?.simulate || loadingState[job.id]?.gap || loadingState[job.id]?.upskill) && (
                  <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-on-surface-variant">
                    AI is analyzing this role...
                  </div>
                )}

                {errors[job.id] && <ErrorState compact message={errors[job.id]} onRetry={() => void handleSimulate(job)} />}

                {simulations[job.id] && (
                  <section className="rounded-2xl border border-secondary/15 bg-violet-50/40 p-4 space-y-3">
                    <h4 className="text-sm font-black uppercase tracking-[0.15em] text-secondary">Apply Simulation</h4>
                    <p className="text-lg font-black text-primary">Selection Chance: {simulations[job.id].selection_probability}%</p>
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-on-surface-variant mb-1">Missing Skills</p>
                      <div className="flex flex-wrap gap-2">
                        {simulations[job.id].missing_skills.length > 0 ? simulations[job.id].missing_skills.map((skill) => (
                          <span key={skill} className="px-3 py-1 rounded-xl bg-red-50 border border-red-100 text-red-700 text-xs font-bold">
                            {skill}
                          </span>
                        )) : <span className="text-sm text-green-700 font-bold">No critical missing skills</span>}
                      </div>
                    </div>
                    <div>
                      <p className="text-xs font-black uppercase tracking-wider text-on-surface-variant mb-1">Interview Tips</p>
                      <ul className="space-y-1">
                        {simulations[job.id].tips.map((tip) => (
                          <li key={tip} className="text-sm text-on-surface-variant">• {tip}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-1">
                      <p className="text-xs font-black uppercase tracking-wider text-primary">Insight</p>
                      <p className="text-sm font-semibold text-primary">{simulations[job.id].insight}</p>
                      <p className="text-xs font-black uppercase tracking-wider text-on-surface-variant mt-2">Reason</p>
                      <p className="text-sm text-on-surface-variant">{simulations[job.id].reason}</p>
                      {simulations[job.id].actions?.length > 0 && (
                        <>
                          <p className="text-xs font-black uppercase tracking-wider text-on-surface-variant mt-2">Actions</p>
                          <ul className="space-y-1">
                            {simulations[job.id].actions.map((action) => (
                              <li key={action} className="text-sm text-on-surface-variant">• {action}</li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>
                  </section>
                )}

                <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <h4 className="text-sm font-black uppercase tracking-[0.15em] text-primary">Skill Gap Breakdown</h4>
                  {skillGaps[job.id] ? (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {skillGaps[job.id].matched_skills.map((skill) => (
                          <div key={`ok-${skill}`} className="rounded-xl bg-green-50 border border-green-100 px-3 py-2 text-sm font-semibold text-green-700">
                            ✔ {skill}
                          </div>
                        ))}
                        {skillGaps[job.id].missing_skills.map((skill) => (
                          <div key={`miss-${skill}`} className="rounded-xl bg-red-50 border border-red-100 px-3 py-2 text-sm font-semibold text-red-700">
                            ✖ {skill}
                          </div>
                        ))}
                      </div>
                      <p className="text-sm font-bold text-on-surface-variant">
                        Gap: <span className="text-red-600">{skillGaps[job.id].gap_percentage}%</span>
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-on-surface-variant">Tap this card to generate required-vs-your-skill comparison.</p>
                  )}
                </section>

                <section className="rounded-2xl border border-secondary/20 bg-secondary/5 p-4 space-y-3">
                  <h4 className="text-sm font-black uppercase tracking-[0.15em] text-secondary">Unlock This Job</h4>
                  {upskillPaths[job.id] ? (
                    <>
                      <div className="space-y-2">
                        {upskillPaths[job.id].recommended_skills.map((skill, idx) => (
                          <p key={`${skill}-${idx}`} className="text-sm text-on-surface-variant font-semibold">
                            Learn <span className="text-primary font-black">{skill}</span> ({upskillPaths[job.id].time_estimates[idx] ?? '1 week'})
                          </p>
                        ))}
                      </div>
                      <p className="text-sm font-bold text-on-surface-variant">
                        Match improves from <span className="text-primary">{job.match}%</span> to{' '}
                        <span className="text-green-700">{upskillPaths[job.id].improved_match}%</span>
                      </p>
                      <button
                        onClick={() => void fetchUpskillPath(job)}
                        className="w-full h-12 rounded-2xl font-black text-xs uppercase tracking-widest border-2 border-secondary text-secondary hover:bg-secondary/5 transition-all"
                      >
                        Start Learning Path
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={() => void fetchUpskillPath(job)}
                      className="w-full h-12 rounded-2xl font-black text-xs uppercase tracking-widest border-2 border-secondary text-secondary hover:bg-secondary/5 transition-all"
                    >
                      Generate Learning Path
                    </button>
                  )}
                </section>
              </div>
            )}
          </motion.article>
        ))}
      </div>
    </div>
  );
}
