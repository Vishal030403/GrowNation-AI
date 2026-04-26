import { motion } from 'motion/react';
import { cn } from '@/src/lib/utils';
import { useEffect, useRef, useState } from 'react';
import { type UserProfile } from '@/src/data/careerData';
import { useGuidedFlow } from '@/src/context/GuidedFlowContext';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { postFutureAnalyze, type FutureAnalyzeResponse } from '@/src/lib/aiClient';
import { ErrorState } from '@/src/components/ui/ErrorState';

export function FutureReadiness({ profile }: { profile: UserProfile }) {
  const timelineNodes: { id: 'now' | '6_months' | '1_year' | '3_years'; label: string; yearLabel: string }[] = [
    { id: 'now', label: 'Now', yearLabel: 'Current' },
    { id: '6_months', label: '6 months', yearLabel: '6-Month Projection' },
    { id: '1_year', label: '1 year', yearLabel: '1-Year Projection' },
    { id: '3_years', label: '3 years', yearLabel: '3-Year Projection' },
  ];
  const [activeHorizon, setActiveHorizon] = useState<'now' | '6_months' | '1_year' | '3_years'>('1_year');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [analysis, setAnalysis] = useState<FutureAnalyzeResponse | null>(null);
  const { isGuidedMode, currentStep } = useGuidedFlow();
  const riskSectionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isGuidedMode || currentStep !== 2 || !riskSectionRef.current) return;
    riskSectionRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [isGuidedMode, currentStep]);

  useEffect(() => {
    let mounted = true;
    const run = async () => {
      setIsLoading(true);
      setError('');
      try {
        const response = await postFutureAnalyze({
          user_skills: [
            ...profile.skillScores.map((item) => item.name),
            ...profile.skillClusters.flatMap((item) => item.tags),
          ],
          job_domain: profile.currentRole,
          horizon: activeHorizon,
        });
        if (!mounted) return;
        setAnalysis(response);
      } catch {
        if (!mounted) return;
        setError('Something went wrong. Please try again.');
      } finally {
        if (mounted) setIsLoading(false);
      }
    };
    void run();
    return () => {
      mounted = false;
    };
  }, [profile, activeHorizon]);

  const risk = analysis?.risk_score ?? 32;
  const alignment = analysis?.domain_alignment ?? 68;
  const suggestions = analysis?.suggestions ?? [
    'Add one advanced technical specialization',
    'Practice high-variance troubleshooting scenarios',
    'Improve digital workflow documentation',
  ];

  return (
    <div className="flex flex-col min-h-screen pt-20 px-4 pb-24 max-w-7xl mx-auto space-y-12">
      <section className="flex flex-col items-center justify-center text-center py-12 px-6">
        <h2 className="text-[32px] md:text-[48px] font-black text-primary mb-2">Future Readiness</h2>
        <p className="text-on-surface-variant font-medium text-lg max-w-xl mx-auto">Evaluating your competitive edge in the age of global automation.</p>
      </section>

      {isLoading ? (
        <div className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-4 bg-white rounded-[40px] p-10 border border-slate-200 space-y-5">
              <Skeleton className="h-6 w-36" />
              <Skeleton className="h-60 w-60 rounded-full mx-auto" />
              <Skeleton className="h-4 w-full" />
            </div>
            <div className="lg:col-span-8 space-y-6">
              <Skeleton className="h-44 w-full rounded-[40px]" />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                <Skeleton className="h-40 w-full rounded-3xl" />
                <Skeleton className="h-40 w-full rounded-3xl" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <Skeleton className="h-80 w-full rounded-[40px]" />
            <Skeleton className="h-80 w-full rounded-[40px]" />
          </div>
        </div>
      ) : (
      <>
      {error && <ErrorState compact message={error} onRetry={() => window.location.reload()} />}
      <div
        ref={riskSectionRef}
        className={cn(
          'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:items-start rounded-[44px] transition-all',
          isGuidedMode && currentStep === 2 ? 'ring-4 ring-secondary/30 shadow-[0_0_0_10px_rgba(75,65,225,0.08)]' : '',
        )}
      >
        {/* Risk Assessment Circle */}
        <div className="lg:col-span-4 flex flex-col items-center justify-center p-10 bg-white rounded-[40px] shadow-sm border border-slate-200">
          <h3 className="text-xl font-bold mb-10">Risk Exposure</h3>
          
          <div className="relative w-64 h-64 flex items-center justify-center">
            <svg className="w-full h-full -rotate-90 transform" viewBox="0 0 100 100">
              <circle 
                className="text-slate-50" 
                cx="50" cy="50" r="44" 
                fill="transparent" 
                stroke="currentColor" 
                strokeWidth="10" 
              />
              <motion.circle
                initial={{ strokeDashoffset: 276 }}
                animate={{ strokeDashoffset: 276 - (276 * (risk / 100)) }}
                transition={{ duration: 1.5, ease: "easeOut" }}
                className="text-secondary ai-glow" 
                cx="50" cy="50" r="44" 
                fill="transparent" 
                stroke="currentColor" 
                strokeWidth="10" 
                strokeDasharray="276" 
                strokeLinecap="round" 
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[64px] font-black text-primary leading-none tracking-tighter">{risk}%</span>
              <span className="text-[12px] font-black tracking-[0.3em] text-secondary uppercase mt-2">Low Risk</span>
            </div>
          </div>
          
          <p className="mt-12 px-4 text-on-surface-variant text-center font-bold text-sm leading-relaxed">
            {profile.name}'s skillset is <span className="text-emerald-600">{alignment}% aligned</span> with future domain demand through 2030.
          </p>
        </div>

        {/* Mid Column: Insights & Skills */}
        <div className="lg:col-span-8 flex flex-col gap-8">
          <motion.section 
            className="bg-primary-container p-8 rounded-[40px] text-white border-2 border-white/5 shadow-2xl relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-secondary/10 blur-[80px] rounded-full"></div>
            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <span className="material-symbols-outlined text-secondary text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>psychology</span>
                <h3 className="font-bold text-[14px] tracking-[0.2em] uppercase opacity-80">AI Impact Analysis</h3>
              </div>
              <p className="text-[20px] md:text-[24px] text-slate-100 leading-relaxed font-medium">
                In <span className="font-black text-white underline decoration-secondary decoration-4 underline-offset-4">{profile.currentRole}</span>, {analysis?.insight ?? 'automation changes task demand, but human judgment remains valuable in complex scenarios.'}
              </p>
              <p className="mt-4 text-sm text-slate-200">{analysis?.reason}</p>
            </div>
          </motion.section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="bg-emerald-50 p-6 rounded-3xl border border-emerald-100 space-y-6">
              <div className="flex items-center gap-3 text-emerald-700">
                <span className="material-symbols-outlined text-xl font-bold">verified_user</span>
                <span className="text-[12px] font-black tracking-widest uppercase">Augmentation Alpha</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.safeSkills.slice(0, 3).map(s => (
                  <span key={s} className="px-4 py-2 bg-white text-[12px] font-black rounded-xl border border-emerald-100 text-emerald-800 uppercase tracking-tighter">
                    {s}
                  </span>
                ))}
              </div>
            </div>
            
            <div className="bg-red-50 p-6 rounded-3xl border border-red-100 space-y-6">
              <div className="flex items-center gap-3 text-red-600">
                <span className="material-symbols-outlined text-xl font-bold">warning</span>
                <span className="text-[12px] font-black tracking-widest uppercase">Automation Beta</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {profile.atRiskSkills.map(s => (
                  <span key={s} className="px-4 py-2 bg-white text-[12px] font-black rounded-xl border border-red-100 text-red-800 uppercase tracking-tighter">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <section className="bg-surface-container p-8 rounded-[40px] space-y-8 flex flex-col justify-between">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-2xl">Evolution Timeline</h3>
            <div className="bg-white px-4 py-2 rounded-2xl shadow-sm border border-slate-100">
               <span className="text-secondary font-black text-lg tracking-tighter">
                {timelineNodes.find((node) => node.id === activeHorizon)?.yearLabel}
              </span>
            </div>
          </div>
          <div className="relative py-4">
            <div className="h-2 bg-white rounded-full border border-slate-200 relative">
              <motion.div
                className="absolute top-0 left-0 h-full bg-secondary rounded-full"
                animate={{ width: `${((timelineNodes.findIndex((node) => node.id === activeHorizon) + 1) / timelineNodes.length) * 100}%` }}
                transition={{ duration: 0.35, ease: 'easeInOut' }}
              />
            </div>
            <div className="flex justify-between mt-5 gap-2">
              {timelineNodes.map((node, idx) => {
                const active = node.id === activeHorizon;
                return (
                  <button
                    key={node.id}
                    onClick={() => setActiveHorizon(node.id)}
                    className={cn(
                      'flex-1 rounded-xl border px-2 py-2 text-[11px] font-black tracking-[0.08em] uppercase transition-all',
                      active
                        ? 'bg-secondary text-white border-secondary shadow-md'
                        : 'bg-white text-slate-500 border-slate-200 hover:border-secondary/40',
                    )}
                  >
                    <span className="block">{node.label}</span>
                    <span className={cn('block mt-1 text-[9px]', active ? 'text-white/80' : 'text-slate-400')}>T{idx + 1}</span>
                  </button>
                );
              })}
            </div>
          </div>
          <div className="p-8 bg-white/80 backdrop-blur-md rounded-3xl border border-white shadow-sm ring-1 ring-slate-100">
            <p className="text-[16px] text-on-surface-variant leading-relaxed font-bold">
              At <span className="font-black text-primary">{timelineNodes.find((node) => node.id === activeHorizon)?.label}</span>, your risk is{' '}
              <span className="text-secondary">{risk}%</span> and alignment is <span className="text-primary">{alignment}%</span>. Focus on the suggested actions to improve trajectory.
            </p>
          </div>
        </section>

        <section className="bg-secondary-container p-8 rounded-[40px] text-white space-y-8">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-3xl" style={{ fontVariationSettings: "'FILL' 1" }}>auto_awesome</span>
            <span className="text-[12px] font-black tracking-[0.3em] uppercase">High-Value Upskilling Targets</span>
          </div>
          <div className="space-y-8">
            {suggestions.map((item, idx) => (
              <div key={item} className="space-y-3">
                <div className="flex justify-between items-end">
                  <div>
                    <p className="text-lg font-bold truncate">{item}</p>
                    <p className="text-[11px] text-white/50 font-black uppercase tracking-wider">Future readiness recommendation</p>
                  </div>
                  <span className="text-xl font-black">{Math.max(40, 70 - idx * 10)}%</span>
                </div>
                <div className="w-full h-3 bg-white/10 rounded-full overflow-hidden p-0.5 border border-white/5">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(40, 70 - idx * 10)}%` }}
                    transition={{ duration: 1.2, ease: "easeOut" }}
                    className="h-full bg-white rounded-full shadow-[0_0_15px_rgba(255,255,255,0.4)]"
                  />
                </div>
              </div>
            ))}
          </div>
          {analysis?.actions?.length ? (
            <div className="bg-white/10 rounded-2xl p-4">
              <p className="text-[11px] uppercase tracking-[0.2em] font-black mb-2">Actions</p>
              <ul className="space-y-1">
                {analysis.actions.map((action) => (
                  <li key={action} className="text-sm">- {action}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>
      </>
      )}
    </div>
  );
}
