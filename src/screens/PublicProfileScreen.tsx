import { useEffect, useMemo, useState } from 'react';
import { getUserProfile, type PublicUserProfileResponse } from '@/src/lib/aiClient';
import { cn } from '@/src/lib/utils';

type PublicProfileScreenProps = {
  profileId: string;
};

export function PublicProfileScreen({ profileId }: PublicProfileScreenProps) {
  const [profile, setProfile] = useState<PublicUserProfileResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      setIsLoading(true);
      try {
        const response = await getUserProfile(profileId);
        if (!isMounted) return;
        setProfile(response);
        setError('');
      } catch {
        if (!isMounted) return;
        setError('This public profile is currently unavailable.');
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void load();
    return () => {
      isMounted = false;
    };
  }, [profileId]);

  const topSkills = useMemo(() => (profile?.skills ?? []).slice(0, 6), [profile]);
  const scoreCards = [
    { label: 'Reliability Score', value: profile?.reliability_score ?? 0, color: 'bg-emerald-500' },
    { label: 'Risk Score', value: profile?.risk_score ?? 0, color: 'bg-amber-500' },
    { label: 'Fit Score', value: profile?.fit_score ?? 0, color: 'bg-secondary' },
  ];

  return (
    <div className="flex flex-col min-h-screen pt-24 px-4 pb-16 max-w-5xl mx-auto space-y-6">
      <section className="bg-white rounded-[28px] border border-slate-200 p-6 md:p-8 shadow-sm space-y-4">
        <p className="text-[11px] font-black uppercase tracking-[0.2em] text-secondary">Public Skill Passport</p>
        <h1 className="text-3xl md:text-4xl font-black text-primary">{profile?.user_info.name ?? 'Candidate Profile'}</h1>
        <p className="text-on-surface-variant font-medium">
          {profile?.user_info.current_role ?? 'Professional Profile'} • {profile?.user_info.years_experience ?? '--'} years experience •{' '}
          {profile?.user_info.location ?? 'Location unavailable'}
        </p>
        <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200">
          <span className="text-[10px] font-black uppercase tracking-[0.18em] text-on-surface-variant">Passport ID</span>
          <span className="text-sm font-black text-primary">{profile?.passport_id ?? profileId}</span>
        </div>
      </section>

      {isLoading && (
        <section className="bg-white rounded-[28px] border border-slate-200 p-6 shadow-sm">
          <p className="text-on-surface-variant font-medium">Loading recruiter view...</p>
        </section>
      )}

      {error && (
        <section className="bg-red-50 rounded-[28px] border border-red-200 p-6 shadow-sm">
          <p className="text-red-700 font-medium">{error}</p>
        </section>
      )}

      {!!profile && (
        <>
          <section className="bg-white rounded-[28px] border border-slate-200 p-6 md:p-8 shadow-sm space-y-4">
            <h2 className="text-2xl font-black text-primary">Recruiter Evaluation</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {scoreCards.map((item) => (
                <article key={item.label} className="rounded-2xl border border-slate-200 p-4 space-y-2">
                  <div className="flex justify-between items-center">
                    <p className="text-[11px] font-black uppercase tracking-[0.18em] text-on-surface-variant">{item.label}</p>
                    <span className="text-sm font-black text-primary">{item.value}/100</span>
                  </div>
                  <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', item.color)} style={{ width: `${item.value}%` }} />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-[28px] border border-slate-200 p-6 md:p-8 shadow-sm space-y-4">
            <h2 className="text-2xl font-black text-primary">Skills Overview</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {topSkills.map((skill) => (
                <article key={skill.name} className="rounded-2xl border border-slate-200 p-4 space-y-2 bg-slate-50/60">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-primary">{skill.name}</p>
                    <span className="text-secondary font-black">{skill.confidence}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-secondary rounded-full" style={{ width: `${skill.confidence}%` }} />
                  </div>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-[28px] border border-slate-200 p-6 md:p-8 shadow-sm space-y-3">
            <h2 className="text-2xl font-black text-primary">Proof of Skill</h2>
            <p className="text-on-surface-variant font-medium">Based on {profile.proof_of_skill.task_count_label}</p>
            <p className="text-on-surface-variant font-medium">{profile.proof_of_skill.confidence_reason}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              {profile.proof_of_skill.task_examples.map((task) => (
                <span key={task} className="px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-on-surface-variant">
                  {task}
                </span>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
