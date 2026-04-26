import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { createUser, postUserIntake, updateUser } from '@/src/lib/aiClient';
import { useUserContext } from '@/src/context/UserContext';

type ManualTextInputProps = {
  onBackToVoice: () => void;
  onSaveProfile: () => void;
};

export function ManualTextInput({ onBackToVoice, onSaveProfile }: ManualTextInputProps) {
  const { userData, setUserData, userId, setUserId } = useUserContext();
  const [name, setName] = useState(userData.name);
  const [role, setRole] = useState(userData.role);
  const [experience, setExperience] = useState(userData.experience > 0 ? String(userData.experience) : '');
  const [location, setLocation] = useState(userData.location);
  const [skills, setSkills] = useState(userData.skills.join(', '));
  const [storyText, setStoryText] = useState('');
  const [saveMessage, setSaveMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleSaveProfile = async () => {
    if (!name.trim() || !role.trim() || !experience.trim() || !location.trim()) {
      setErrorMessage('Please complete name, role, experience, and location before saving.');
      return;
    }
    setIsSaving(true);
    setErrorMessage('');
    setSaveMessage('');
    const normalizedSkills = skills
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
    const normalizedExperience = Number.parseInt(experience, 10) || 0;
    const profilePayload = {
      name: name.trim(),
      role: role.trim(),
      experience: normalizedExperience,
      location: location.trim(),
      narrative: storyText.trim(),
      skills: normalizedSkills,
    };
    setUserData(profilePayload);
    try {
      const emailSlug = profilePayload.name.toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/(^\.|\.$)/g, '') || 'user';
      let activeUserId = userId;
      if (!activeUserId) {
        const created = await createUser({
          name: profilePayload.name,
          email: `${emailSlug}.${Date.now()}@gotskilled.app`,
          location: profilePayload.location,
          profession: profilePayload.role,
          experience_years: profilePayload.experience,
          skills: Object.fromEntries(
            profilePayload.skills.map((skill) => [
              skill,
              { level: 'Intermediate', demand: 'High', growth: '+10%' },
            ]),
          ),
          risk_score: 40,
          readiness_score: 62,
        });
        activeUserId = created.id;
        setUserId(created.id);
      } else {
        await updateUser(activeUserId, {
          name: profilePayload.name,
          location: profilePayload.location,
          profession: profilePayload.role,
          experience_years: profilePayload.experience,
          skills: Object.fromEntries(
            profilePayload.skills.map((skill) => [
              skill,
              { level: 'Intermediate', demand: 'High', growth: '+10%' },
            ]),
          ),
        });
      }
      if (storyText.trim() && activeUserId) {
        const intakeResult = await postUserIntake({ user_id: activeUserId, raw_text: storyText.trim() });
        setUserData({
          experience: intakeResult.experience_years,
          skills: Object.keys(intakeResult.skills ?? {}),
          narrative: storyText.trim(),
        });
      }
      setSaveMessage('Profile details saved to database.');
    } catch {
      setErrorMessage('Could not save to database right now. Please try again.');
      setSaveMessage('');
    } finally {
      onSaveProfile();
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen pt-24 md:pt-32 px-6 pb-24 md:pb-32 max-w-7xl mx-auto items-center">
      <div className="max-w-2xl w-full">
        <div className="w-full flex justify-between items-center mb-14 gap-4">
          <div className="flex-1 h-3 bg-secondary rounded-full shadow-[0_0_12px_rgba(75,65,225,0.4)]"></div>
          <div className="flex-1 h-3 bg-slate-100 rounded-full"></div>
          <div className="flex-1 h-3 bg-slate-100 rounded-full"></div>
          <div className="flex-1 h-3 bg-slate-100 rounded-full"></div>
        </div>

        <div className="text-center mb-10 space-y-5">
          <div className="inline-flex items-center gap-3 px-6 py-2 bg-violet-50 border border-violet-100 rounded-2xl">
            <span className="material-symbols-outlined text-secondary text-lg" style={{ fontVariationSettings: "'FILL' 1" }}>
              edit_note
            </span>
            <span className="text-[12px] font-black text-secondary tracking-[0.2em] uppercase">Manual Intake</span>
          </div>
          <h2 className="text-[40px] md:text-[56px] font-black text-primary leading-[1.1] tracking-tighter">
            Type your experience
          </h2>
          <p className="text-lg text-on-surface-variant font-medium max-w-xl mx-auto">
            Share your day-to-day work, strongest projects, and real outcomes. The richer your story, the better your skill map.
          </p>
        </div>

        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="bg-white p-6 md:p-8 rounded-[32px] border border-slate-100 shadow-sm space-y-4"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="space-y-2 text-[12px] font-black text-primary tracking-[0.1em] uppercase">
              Full Name
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Your full name"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-secondary/40"
              />
            </label>
            <label className="space-y-2 text-[12px] font-black text-primary tracking-[0.1em] uppercase">
              Current Role
              <input
                value={role}
                onChange={(event) => setRole(event.target.value)}
                placeholder="e.g. Mobile Repair Technician"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-secondary/40"
              />
            </label>
            <label className="space-y-2 text-[12px] font-black text-primary tracking-[0.1em] uppercase">
              Experience (Years)
              <input
                value={experience}
                onChange={(event) => setExperience(event.target.value)}
                placeholder="e.g. 3"
                type="number"
                min={0}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-secondary/40"
              />
            </label>
            <label className="space-y-2 text-[12px] font-black text-primary tracking-[0.1em] uppercase">
              Location
              <input
                value={location}
                onChange={(event) => setLocation(event.target.value)}
                placeholder="e.g. Delhi, India"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-secondary/40"
              />
            </label>
          </div>
          <label className="space-y-2 block text-[12px] font-black text-primary tracking-[0.1em] uppercase">
            Skills (comma-separated)
            <input
              value={skills}
              onChange={(event) => setSkills(event.target.value)}
              placeholder="mobile repair, diagnostics, customer handling"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-secondary/40"
            />
          </label>
          <label htmlFor="manual-intake" className="block text-[12px] font-black text-primary tracking-[0.2em] uppercase">
            Your Narrative
          </label>
          <textarea
            id="manual-intake"
            value={storyText}
            onChange={(event) => setStoryText(event.target.value)}
            placeholder="Example: I coordinate a small construction team, plan schedules, monitor safety, and reduce delays by resolving material bottlenecks quickly..."
            className="w-full min-h-[220px] resize-y rounded-2xl border border-slate-200 px-4 py-4 text-[15px] leading-relaxed text-primary placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-secondary/40 focus:border-secondary/50"
          />
          <p className="text-xs text-slate-500 font-medium">
            Tip: Mention tools, decisions, team size, constraints, and measurable impact.
          </p>
        </motion.div>

        <div className="flex flex-col sm:flex-row gap-4 mt-8">
          <button
            onClick={() => void handleSaveProfile()}
            disabled={isSaving}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-primary text-white text-[12px] font-black tracking-widest uppercase hover:bg-secondary transition-all disabled:opacity-70"
          >
            {isSaving ? 'Updating...' : 'Save & Update Profile'}
          </button>
          <button
            onClick={onBackToVoice}
            className="w-full sm:w-auto px-6 py-3 rounded-2xl border border-slate-200 text-primary text-[12px] font-black tracking-widest uppercase hover:bg-slate-50 transition-all"
          >
            Back to voice intake
          </button>
        </div>
        {saveMessage && <p className="mt-3 text-sm font-medium text-emerald-700">{saveMessage}</p>}
        {errorMessage && <p className="mt-2 text-sm font-medium text-red-600">{errorMessage}</p>}
      </div>
    </div>
  );
}
