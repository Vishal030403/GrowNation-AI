import { useEffect, useMemo, useState } from 'react';
import { buildJobsForProfile, type UserProfile } from '@/src/data/careerData';
import { cn } from '@/src/lib/utils';
import { getHeatmapData, postRecommendLocations, type MapRecommendation } from '@/src/lib/aiClient';
import { Skeleton } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { useFetchWithState } from '@/src/hooks/useFetchWithState';
import { useNetworkStatus } from '@/src/hooks/useNetworkStatus';

type RegionPoint = {
  name: string;
  country: string;
  lat: number;
  lng: number;
  x: number;
  y: number;
  avgIncome: string;
  topJobs: string[];
};

const mapPoints: RegionPoint[] = [
  { name: 'Lucknow', country: 'India', lat: 26.8467, lng: 80.9462, x: 68, y: 39, avgIncome: '₹22k-₹40k', topJobs: ['Mobile Technician', 'Service Desk Associate'] },
  { name: 'Bangalore', country: 'India', lat: 12.9716, lng: 77.5946, x: 66.8, y: 45.5, avgIncome: '₹30k-₹60k', topJobs: ['Hardware Engineer', 'Device Diagnostics Associate'] },
  { name: 'Hyderabad', country: 'India', lat: 17.385, lng: 78.4867, x: 67.4, y: 43.3, avgIncome: '₹28k-₹52k', topJobs: ['Repair QA Technician', 'Field Service Associate'] },
  { name: 'Dubai', country: 'UAE', lat: 25.2048, lng: 55.2708, x: 61.8, y: 39, avgIncome: '₹50k-₹90k', topJobs: ['Electronics Support Specialist', 'Service Advisor'] },
  { name: 'Doha', country: 'Qatar', lat: 25.2854, lng: 51.531, x: 60.8, y: 39.8, avgIncome: '₹45k-₹80k', topJobs: ['Field Service Technician', 'Warranty Associate'] },
  { name: 'Lagos', country: 'Nigeria', lat: 6.5244, lng: 3.3792, x: 47.2, y: 48.5, avgIncome: '₹20k-₹38k', topJobs: ['Device Repair Specialist', 'Support Technician'] },
];

const getHeatColor = (score: number) => {
  if (score >= 75) return '#16a34a';
  if (score >= 60) return '#eab308';
  return '#ef4444';
};

const demandColor = (demand: string) => {
  if (demand === 'High') return 'text-emerald-700 bg-emerald-50 border-emerald-100';
  if (demand === 'Medium') return 'text-amber-700 bg-amber-50 border-amber-100';
  return 'text-red-700 bg-red-50 border-red-100';
};

export function PolicymakerDashboard({ profile }: { profile: UserProfile }) {
  const [heatmapData, setHeatmapData] = useState<Record<string, number>>({});
  const [recommendations, setRecommendations] = useState<MapRecommendation[]>([]);
  const [selectedLocation, setSelectedLocation] = useState<MapRecommendation | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { isOnline } = useNetworkStatus();
  const {
    data: heatDataResponse,
    loading: heatmapLoading,
    error: heatmapError,
    fromCache,
    refetch: refetchHeatmap,
  } = useFetchWithState<Record<string, number>>({
    cacheKey: 'gotskilled.map.heatmap',
    fetcher: () => getHeatmapData(),
    fallbackData: { India: 75, UAE: 82, Qatar: 74, Nigeria: 55 },
  });

  const userSkills = useMemo(
    () =>
      Array.from(
        new Set([
          ...profile.skillScores.map((skill) => skill.name),
          ...profile.skillClusters.flatMap((cluster) => cluster.tags),
        ]),
      ),
    [profile],
  );

  const currentLocation = profile.location;

  useEffect(() => {
    if (heatDataResponse) setHeatmapData(heatDataResponse);
  }, [heatDataResponse]);

  useEffect(() => {
    const cachedRecommendations = localStorage.getItem('gotskilled.map.recommendations');
    if (cachedRecommendations) {
      const parsed = JSON.parse(cachedRecommendations) as MapRecommendation[];
      setRecommendations(parsed);
      if (parsed[0]) setSelectedLocation(parsed[0]);
    }
  }, []);

  const handleRecommend = async () => {
    if (!isOnline) {
      setError('You are offline. Showing saved location recommendations.');
      return;
    }
    setIsLoading(true);
    setError('');
    try {
      const response = await postRecommendLocations({
        user_skills: userSkills,
        current_location: currentLocation,
      });
      setRecommendations(response);
      setSelectedLocation(response[0] ?? null);
      localStorage.setItem('gotskilled.map.recommendations', JSON.stringify(response));
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const currentScore = heatmapData.India ?? 68;
  const selectedScore = selectedLocation?.opportunity_score ?? currentScore;
  const incomeDelta = selectedLocation ? Math.max(5, Math.round(((selectedLocation.opportunity_score - currentScore) / Math.max(currentScore, 1)) * 100)) : 0;
  const jobsDelta = selectedLocation ? Math.max(8, Math.round((selectedLocation.opportunity_score - 55) * 0.8)) : 0;
  const riskDelta = selectedLocation ? Math.max(5, Math.round((100 - selectedLocation.opportunity_score) * 0.2)) : 0;

  return (
    <div className="flex flex-col min-h-screen pt-20 px-4 pb-28 max-w-7xl mx-auto space-y-6">
      <section className="bg-white p-6 md:p-8 rounded-[30px] border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-3xl md:text-4xl font-black text-primary">AI Opportunity Map</h2>
            <p className="text-on-surface-variant font-medium mt-2">Find where your skills earn better outcomes and whether relocation makes sense.</p>
          </div>
          <button
            onClick={() => void handleRecommend()}
            disabled={isLoading}
            className="h-12 px-5 rounded-2xl bg-secondary text-white font-black text-xs uppercase tracking-[0.15em] disabled:opacity-70"
          >
            {isLoading ? 'Analyzing...' : 'Suggest Better Locations'}
          </button>
        </div>
        {error && <p className="text-sm text-red-600 font-semibold">{error}</p>}
        {!isOnline && <p className="text-sm text-amber-700 font-semibold">You are offline. Showing saved map data.</p>}
        {fromCache && <p className="text-xs text-amber-700 font-semibold">Using cached opportunity data.</p>}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 bg-white rounded-[30px] border border-slate-200 p-4 md:p-5 shadow-sm space-y-3">
          <div className="flex items-center justify-between px-2">
            <h3 className="text-xl font-black text-primary">Opportunity Heatmap</h3>
            <div className="flex items-center gap-3 text-[11px] font-black uppercase tracking-widest">
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-emerald-500" />High</span>
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-amber-400" />Medium</span>
              <span className="inline-flex items-center gap-1"><span className="w-3 h-3 rounded-full bg-red-500" />Low</span>
            </div>
          </div>
          {heatmapError && Object.keys(heatmapData).length === 0 && (
            <ErrorState compact message="Could not refresh live heatmap. Showing fallback data." onRetry={() => void refetchHeatmap()} />
          )}
          {heatmapError && Object.keys(heatmapData).length > 0 && (
            <p className="text-xs text-amber-700 font-semibold px-2">Live refresh failed. Showing available map data.</p>
          )}
          <div className="h-[480px] rounded-3xl overflow-hidden border border-slate-200">
            {heatmapLoading ? (
              <div className="h-full w-full p-4 space-y-3 bg-white">
                <Skeleton className="h-full w-full rounded-2xl" />
              </div>
            ) : (
            <div className="h-full w-full bg-slate-50/70 p-4">
              <div className="relative h-full w-full rounded-2xl border border-slate-200 overflow-hidden bg-slate-100">
                <img
                  src="https://upload.wikimedia.org/wikipedia/commons/8/80/World_map_-_low_resolution.svg"
                  alt="World map"
                  className="absolute inset-0 w-full h-full object-cover opacity-55"
                />
                <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-white/35" />
                {mapPoints.map((point) => {
                  const score = heatmapData[point.country] ?? 58;
                  const markerColor = getHeatColor(score);
                  const matchedRecommendation = recommendations.find((item) => item.location.toLowerCase().includes(point.name.toLowerCase()));
                  const selected = selectedLocation?.location.includes(point.name);
                  return (
                    <button
                      key={`${point.name}-${point.country}`}
                      className={cn(
                        'absolute -translate-x-1/2 -translate-y-1/2 transition-all',
                        selected ? 'z-20 scale-110' : 'z-10',
                      )}
                      style={{ left: `${point.x}%`, top: `${point.y}%` }}
                      aria-label={`Select ${point.name}`}
                      onClick={() =>
                        setSelectedLocation(
                          matchedRecommendation ?? {
                            location: `${point.name}, ${point.country}`,
                            opportunity_score: score,
                            income_range: point.avgIncome,
                            demand: score >= 75 ? 'High' : score >= 60 ? 'Medium' : 'Low',
                            top_jobs: point.topJobs,
                            risk_level: score >= 75 ? 'Low' : score >= 60 ? 'Medium' : 'High',
                            latitude: point.lat,
                            longitude: point.lng,
                          },
                        )
                      }
                    >
                      <span
                        className="block w-4 h-4 rounded-full border-2 border-white shadow"
                        style={{ backgroundColor: markerColor }}
                      />
                      <div className="absolute left-3 top-3 whitespace-nowrap bg-white/95 border border-slate-200 rounded-md px-2 py-1 shadow-sm">
                        <p className="font-bold text-primary text-[11px] leading-none">{point.name}</p>
                        <p className="text-[10px] text-on-surface-variant leading-none mt-1">Score {score}</p>
                      </div>
                    </button>
                  );
                })}
                {selectedLocation && (
                  <div className="absolute left-4 bottom-4 bg-white/95 border border-slate-200 rounded-xl p-3 w-[260px] shadow-sm">
                    <p className="font-bold text-primary text-sm">{selectedLocation.location}</p>
                    <p className="text-xs text-on-surface-variant mt-1">Opportunity Score: {selectedLocation.opportunity_score}</p>
                    <p className="text-xs text-on-surface-variant">Income: {selectedLocation.income_range}</p>
                    <p className="text-xs text-on-surface-variant mt-1">Top Jobs: {(selectedLocation.top_jobs ?? []).join(', ') || 'Technical support roles'}</p>
                  </div>
                )}
              </div>
            </div>
            )}
          </div>
        </div>

        <aside className="xl:col-span-4 space-y-4">
          <section className="bg-white rounded-[30px] border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-xl font-black text-primary">Recommended Locations</h3>
            {recommendations.length === 0 && (
              <p className="text-sm text-on-surface-variant">Run “Suggest Better Locations” to see AI relocation recommendations.</p>
            )}
            <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
              {isLoading && (
                <>
                  <Skeleton className="h-28 w-full rounded-2xl" />
                  <Skeleton className="h-28 w-full rounded-2xl" />
                </>
              )}
              {recommendations.map((item) => (
                <article
                  key={item.location}
                  className={cn(
                    'rounded-2xl border p-4 space-y-2 cursor-pointer transition-colors',
                    selectedLocation?.location === item.location ? 'border-secondary bg-secondary/5' : 'border-slate-200',
                  )}
                  onClick={() => setSelectedLocation(item)}
                >
                  <p className="font-bold text-primary">{item.location}</p>
                  <p className="text-sm text-on-surface-variant">Opportunity Score: <span className="font-bold">{item.opportunity_score}</span></p>
                  <p className="text-sm text-on-surface-variant">Income: {item.income_range}</p>
                  <span className={cn('inline-block text-xs font-black px-2 py-1 rounded-lg border', demandColor(item.demand))}>{item.demand} Demand</span>
                  <button className="block text-xs font-black uppercase tracking-wider text-secondary mt-1">View Details</button>
                </article>
              ))}
            </div>
          </section>

          <section className="bg-white rounded-[30px] border border-slate-200 p-5 shadow-sm space-y-4">
            <h3 className="text-xl font-black text-primary">Location Comparison</h3>
            <p className="text-sm text-on-surface-variant font-medium">
              {currentLocation} vs {selectedLocation?.location ?? 'Selected location'}
            </p>
            <div className="grid grid-cols-1 gap-3">
              <div className="rounded-2xl bg-emerald-50 border border-emerald-100 p-3">
                <p className="text-[11px] font-black uppercase tracking-[0.15em] text-emerald-700">Income Difference</p>
                <p className="text-lg font-black text-emerald-700">+{incomeDelta}%</p>
              </div>
              <div className="rounded-2xl bg-blue-50 border border-blue-100 p-3">
                <p className="text-[11px] font-black uppercase tracking-[0.15em] text-blue-700">Job Availability</p>
                <p className="text-lg font-black text-blue-700">+{jobsDelta}%</p>
              </div>
              <div className="rounded-2xl bg-violet-50 border border-violet-100 p-3">
                <p className="text-[11px] font-black uppercase tracking-[0.15em] text-violet-700">Risk Change</p>
                <p className="text-lg font-black text-violet-700">-{riskDelta}%</p>
              </div>
            </div>
          </section>
        </aside>
      </section>

      <section className="bg-white rounded-[30px] border border-slate-200 p-6 shadow-sm space-y-4">
        <h3 className="text-xl font-black text-primary">Skill Demand Snapshot</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {buildJobsForProfile(profile).slice(0, 3).map((job) => (
            <article key={job.id} className="rounded-2xl border border-slate-200 p-4 space-y-2 bg-slate-50/60">
              <p className="font-bold text-primary">{job.title}</p>
              <p className="text-sm text-on-surface-variant">Income: {job.income}</p>
              <p className="text-sm text-on-surface-variant">Demand Fit: {job.match}%</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
