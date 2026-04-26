import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/src/lib/utils';
import {
  getPolicyRiskClusters,
  getPolicySkillGap,
  postPolicySimulation,
  type PolicyRiskClusterItem,
  type PolicySimulationResponse,
  type PolicySkillGapItem,
} from '@/src/lib/aiClient';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { useFetchWithState } from '@/src/hooks/useFetchWithState';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';

const policyActions = [
  'Invest in Skill Training',
  'Tax Incentives for Hiring',
  'Public-Private Apprenticeships',
  'Remote Work Infrastructure',
  'Vocational Education Expansion',
];

const usaInsightByRegion: Record<string, { insight: string; reason: string; actions: string[] }> = {
  California: {
    insight: 'California shows severe mismatch in advanced digital and AI skill demand.',
    reason: 'Tech hiring growth is outpacing regional workforce reskilling programs.',
    actions: [
      'Expand state-backed AI and cybersecurity bootcamps',
      'Create employer-linked cloud certification tracks',
      'Subsidize fast-track workforce transition programs',
    ],
  },
  Texas: {
    insight: 'Texas shows high mismatch in industrial and energy-related skills.',
    reason: 'Rapid industrial expansion is outpacing workforce training pipelines.',
    actions: [
      'Expand vocational institutes in the energy sector',
      'Partner with private companies for apprenticeships',
      'Introduce state-level training subsidies',
    ],
  },
  'New York': {
    insight: 'New York has strong demand pressure in fintech and cyber roles.',
    reason: 'Financial digitization and security requirements are scaling faster than talent supply.',
    actions: [
      'Launch fintech-apprenticeship pathways across boroughs',
      'Expand cybersecurity labs in public colleges',
      'Incentivize analytics retraining for mid-career workers',
    ],
  },
  Florida: {
    insight: 'Florida’s mismatch is concentrated in service plus healthcare-adjacent operations.',
    reason: 'Tourism-driven growth and healthcare expansion need more trained frontline specialists.',
    actions: [
      'Scale regional HVAC and facility training programs',
      'Create healthcare support credential scholarships',
      'Link construction workforce grants to local employers',
    ],
  },
  Illinois: {
    insight: 'Illinois faces manufacturing and robotics capability shortages.',
    reason: 'Automation adoption is growing faster than practical technical training output.',
    actions: [
      'Fund robotics and maintenance tracks in community colleges',
      'Expand supply-chain digital skills apprenticeships',
      'Offer tax credits for on-the-job technical upskilling',
    ],
  },
  Washington: {
    insight: 'Washington demand is strongest in cloud, DevOps, and AI systems engineering.',
    reason: 'Enterprise cloud transformation is accelerating regional skills gaps.',
    actions: [
      'Create statewide cloud architecture fellowships',
      'Scale DevOps credential pathways for graduates',
      'Subsidize AI systems upskilling for existing workers',
    ],
  },
  Ohio: {
    insight: 'Ohio has elevated risk around industrial maintenance and automotive tech mismatch.',
    reason: 'Legacy manufacturing transitions require hybrid digital-mechanical talent.',
    actions: [
      'Increase CNC and industrial maintenance scholarships',
      'Partner with auto employers for apprenticeship pipelines',
      'Provide stackable credentials for advanced shop-floor roles',
    ],
  },
  Georgia: {
    insight: 'Georgia mismatch is rising in logistics automation and infrastructure trades.',
    reason: 'Supply chain modernization is moving faster than workforce retraining.',
    actions: [
      'Launch logistics automation training centers',
      'Expand electrical and construction skill grants',
      'Support warehouse tech apprenticeships with employers',
    ],
  },
};

const severityStyle = (severity: string) => {
  if (severity === 'High') return 'bg-red-50 text-red-700 border-red-100';
  if (severity === 'Medium') return 'bg-amber-50 text-amber-700 border-amber-100';
  return 'bg-emerald-50 text-emerald-700 border-emerald-100';
};

export function PolicyScreen() {
  const [skillGaps, setSkillGaps] = useState<PolicySkillGapItem[]>([]);
  const [riskClusters, setRiskClusters] = useState<PolicyRiskClusterItem[]>([]);
  const [selectedRegion, setSelectedRegion] = useState('California');
  const [selectedPolicy, setSelectedPolicy] = useState(policyActions[0]);
  const [simulation, setSimulation] = useState<PolicySimulationResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { isOnline } = useNetworkStatus();
  const skillGapState = useFetchWithState<PolicySkillGapItem[]>({
    cacheKey: 'gotskilled.policy.skillGap',
    fetcher: () => getPolicySkillGap(),
    fallbackData: [],
  });
  const riskState = useFetchWithState<PolicyRiskClusterItem[]>({
    cacheKey: 'gotskilled.policy.riskClusters',
    fetcher: () => getPolicyRiskClusters(),
    fallbackData: [],
  });

  useEffect(() => {
    if (skillGapState.data) {
      setSkillGaps(skillGapState.data);
      setSelectedRegion((prev) => prev || skillGapState.data?.[0]?.region || 'California');
    }
  }, [skillGapState.data]);

  useEffect(() => {
    if (riskState.data) setRiskClusters(riskState.data);
  }, [riskState.data]);

  useEffect(() => {
    const cached = localStorage.getItem('gotskilled.policy.lastSimulation');
    if (cached) setSimulation(JSON.parse(cached) as PolicySimulationResponse);
  }, []);

  const selectedGap = useMemo(() => skillGaps.find((item) => item.region === selectedRegion), [skillGaps, selectedRegion]);
  const selectedRisk = useMemo(() => riskClusters.find((item) => item.region === selectedRegion), [riskClusters, selectedRegion]);
  const regionFallback = usaInsightByRegion[selectedRegion] ?? {
    insight: `${selectedRegion} shows elevated mismatch in market-relevant technical skills.`,
    reason: 'State-level labor demand is rising faster than local training pipeline output.',
    actions: [
      'Increase funding for vocational programs',
      'Partner with employers on apprenticeships',
      'Track outcomes quarterly and adjust interventions',
    ],
  };

  const runSimulation = async () => {
    if (!isOnline) {
      setError('You are offline. Policy simulation requires internet.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await postPolicySimulation({
        region: selectedRegion,
        policy_type: selectedPolicy,
      });
      setSimulation(response);
      localStorage.setItem('gotskilled.policy.lastSimulation', JSON.stringify(response));
    } catch {
      setError('Policy simulation failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen pt-20 px-4 md:px-6 pb-24 max-w-7xl mx-auto space-y-6">
      <section className="bg-white rounded-[30px] border border-slate-200 p-6 md:p-8 shadow-sm">
        <h2 className="text-3xl md:text-4xl font-black text-primary">Policy Decision Intelligence System</h2>
        <p className="text-on-surface-variant font-medium mt-2">
          Analyze skill gaps, identify youth risk clusters, and simulate policy actions before rollout.
        </p>
      </section>

      {error && <ErrorState message={error} onRetry={() => void runSimulation()} />}
      {!isOnline && <p className="text-sm text-amber-700 font-semibold">Offline mode: showing saved policy data.</p>}

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-[30px] border border-slate-200 p-5 md:p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-2xl font-black text-primary">Skill Gap by Region</h3>
            {isLoading && <span className="text-sm text-on-surface-variant font-semibold">Loading...</span>}
          </div>
          {(skillGapState.loading || riskState.loading) && (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
              <Skeleton className="h-24 w-full rounded-2xl" />
            </div>
          )}
          {!skillGapState.loading && (
          <div className="space-y-3">
            {skillGaps.map((item) => (
              <article
                key={item.region}
                className={cn(
                  'rounded-2xl border p-4 cursor-pointer transition-colors',
                  item.region === selectedRegion ? 'border-secondary bg-secondary/5' : 'border-slate-200 bg-white',
                )}
                onClick={() => setSelectedRegion(item.region)}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="font-bold text-primary">{item.region}</p>
                  <span className={cn('text-xs font-black px-2 py-1 rounded-lg border', severityStyle(item.severity))}>{item.severity}</span>
                </div>
                <p className="text-sm text-on-surface-variant mt-2">
                  Demand vs Supply Mismatch: <span className="font-bold">{item.demand_supply_mismatch}%</span>
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {item.missing_skills.map((skill) => (
                    <span key={skill} className="px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-on-surface-variant">
                      {skill}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
          )}
        </div>

        <div className="xl:col-span-5 bg-white rounded-[30px] border border-slate-200 p-5 md:p-6 shadow-sm space-y-4">
          <h3 className="text-2xl font-black text-primary">Youth Risk Clusters</h3>
          {!riskState.loading && (
          <div className="space-y-3">
            {riskClusters.map((item) => (
              <article key={item.region} className="rounded-2xl border border-slate-200 p-4 bg-slate-50/60">
                <div className="flex items-center justify-between">
                  <p className="font-bold text-primary">{item.region}</p>
                  <span className={cn('text-xs font-black px-2 py-1 rounded-lg border', severityStyle(item.level))}>{item.level}</span>
                </div>
                <div className="mt-2">
                  <div className="flex justify-between text-xs font-black uppercase tracking-wider text-on-surface-variant">
                    <span>Youth at Risk</span>
                    <span>{item.risk_percentage}%</span>
                  </div>
                  <div className="h-2.5 mt-1 bg-slate-100 rounded-full overflow-hidden">
                    <div className={cn('h-full rounded-full', item.level === 'High' ? 'bg-red-500' : item.level === 'Medium' ? 'bg-amber-500' : 'bg-emerald-500')} style={{ width: `${item.risk_percentage}%` }} />
                  </div>
                </div>
              </article>
            ))}
          </div>
          )}
        </div>
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 bg-white rounded-[30px] border border-slate-200 p-5 md:p-6 shadow-sm space-y-4">
          <h3 className="text-2xl font-black text-primary">Policy Simulation Engine</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="space-y-1">
              <span className="text-xs font-black uppercase tracking-wider text-on-surface-variant">Select Region</span>
              <select
                value={selectedRegion}
                onChange={(event) => setSelectedRegion(event.target.value)}
                className="w-full h-12 rounded-xl border border-slate-200 px-3 bg-white font-semibold text-primary"
              >
                {skillGaps.map((item) => (
                  <option key={item.region} value={item.region}>{item.region}</option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-black uppercase tracking-wider text-on-surface-variant">Policy Action</span>
              <select
                value={selectedPolicy}
                onChange={(event) => setSelectedPolicy(event.target.value)}
                className="w-full h-12 rounded-xl border border-slate-200 px-3 bg-white font-semibold text-primary"
              >
                {policyActions.map((action) => (
                  <option key={action} value={action}>{action}</option>
                ))}
              </select>
            </label>
          </div>
          <button
            onClick={() => void runSimulation()}
            disabled={isLoading || !selectedRegion}
            className="h-12 px-5 rounded-2xl bg-secondary text-white font-black text-xs uppercase tracking-[0.15em] disabled:opacity-70"
          >
            {isLoading ? 'Simulating...' : 'Run Policy Simulation'}
          </button>

          {simulation && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <article className="rounded-2xl bg-blue-50 border border-blue-100 p-4">
                <p className="text-xs font-black uppercase tracking-wider text-blue-700">Unemployment Change</p>
                <p className="text-2xl font-black text-blue-700">{simulation.unemployment_change}%</p>
              </article>
              <article className="rounded-2xl bg-emerald-50 border border-emerald-100 p-4">
                <p className="text-xs font-black uppercase tracking-wider text-emerald-700">Risk Reduction</p>
                <p className="text-2xl font-black text-emerald-700">{simulation.risk_reduction}%</p>
              </article>
              <article className="rounded-2xl bg-violet-50 border border-violet-100 p-4">
                <p className="text-xs font-black uppercase tracking-wider text-violet-700">Income Improvement</p>
                <p className="text-2xl font-black text-violet-700">{simulation.income_increase}%</p>
              </article>
            </div>
          )}
        </div>

        <div className="xl:col-span-5 bg-primary-container text-white rounded-[30px] p-5 md:p-6 shadow-sm space-y-4">
          <h3 className="text-2xl font-black">AI Insight Panel</h3>
          <div className="space-y-4 text-slate-100">
            <div>
              <p className="text-xs font-black uppercase tracking-[0.15em] opacity-70 mb-1">Insight</p>
              <p className="font-medium">{simulation?.insight ?? regionFallback.insight}</p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.15em] opacity-70 mb-1">Reason</p>
              <p className="font-medium">{simulation?.reason ?? regionFallback.reason}</p>
            </div>
            <div>
              <p className="text-xs font-black uppercase tracking-[0.15em] opacity-70 mb-1">Recommendation</p>
              <ul className="space-y-1">
                {(simulation?.actions ?? regionFallback.actions).map((action) => (
                  <li key={action} className="font-medium">- {action}</li>
                ))}
              </ul>
            </div>
            <div className="pt-2 border-t border-white/20">
              <p className="text-xs font-black uppercase tracking-[0.15em] opacity-70 mb-1">Selected Region Snapshot</p>
              <p className="font-semibold">Gap Severity: {selectedGap?.severity ?? '--'}</p>
              <p className="font-semibold">Youth Risk: {selectedRisk?.risk_percentage ?? '--'}%</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
