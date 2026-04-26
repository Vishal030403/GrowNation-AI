import type { AssistantContextKey, UserDataPayload } from '@/src/context/AIAssistantContext';

export type ContextChatRequest = {
  query: string;
  context: AssistantContextKey;
  user_data: UserDataPayload;
};

export type AIChatRequest = {
  message: string;
  context?: AssistantContextKey;
  user_data?: UserDataPayload;
};

export type ContextChatResponse = {
  response: string;
  insight: string;
  reason: string;
  actions: string[];
};

export type DecisionBlock = {
  insight: string;
  reason: string;
  actions: string[];
};

export type JobAIRequest = {
  job_id: number;
  user_skills: string[];
  job_title?: string;
  required_skills?: string[];
};

export type JobSimulationResponse = {
  selection_probability: number;
  missing_skills: string[];
  tips: string[];
} & DecisionBlock;

export type SkillGapResponse = {
  matched_skills: string[];
  missing_skills: string[];
  gap_percentage: number;
} & DecisionBlock;

export type UpskillPathResponse = {
  recommended_skills: string[];
  time_estimates: string[];
  improved_match: number;
} & DecisionBlock;

export type PublicUserProfileResponse = {
  user_info: {
    name: string;
    current_role: string;
    years_experience: number;
    location: string;
    education_level: string;
  };
  skills: Array<{ name: string; confidence: number }>;
  confidence_scores: Record<string, number>;
  reliability_score: number;
  risk_score: number;
  fit_score: number;
  proof_of_skill: {
    task_count_label: string;
    confidence_reason: string;
    task_examples: string[];
  };
  passport_id: string;
  profile_url: string;
  qr_code_data_url: string;
};

export type MapRecommendationRequest = {
  user_skills: string[];
  current_location: string;
};

export type MapRecommendation = {
  location: string;
  opportunity_score: number;
  income_range: string;
  demand: 'High' | 'Medium' | 'Low';
  top_jobs?: string[];
  risk_level?: 'Low' | 'Medium' | 'High';
  latitude?: number;
  longitude?: number;
};

export type HeatmapDataResponse = Record<string, number>;
export type PolicySkillGapItem = {
  region: string;
  missing_skills: string[];
  severity: 'High' | 'Medium' | 'Low';
  demand_supply_mismatch: number;
};

export type PolicyRiskClusterItem = {
  region: string;
  risk_percentage: number;
  level: 'High' | 'Medium' | 'Low';
};

export type PolicySimulationRequest = {
  region: string;
  policy_type: string;
};

export type PolicySimulationResponse = {
  unemployment_change: number;
  risk_reduction: number;
  income_increase: number;
  insight: string;
  reason: string;
  actions: string[];
};

export type ProfileUpdateAIRequest = {
  raw_text: string;
};

export type ProfileUpdateAIResponse = {
  extracted_profile_data: {
    summary?: string;
    skills?: string[];
    experience?: number | null;
    domain?: string | null;
  };
};

export type FutureAnalyzeRequest = {
  user_skills: string[];
  job_domain: string;
  horizon?: 'now' | '6_months' | '1_year' | '3_years';
};

export type FutureAnalyzeResponse = {
  risk_score: number;
  domain_alignment: number;
  suggestions: string[];
  insight: string;
  reason: string;
  actions: string[];
};

export type DBUserRecord = {
  id: string;
  name: string;
  email: string;
  location: string;
  profession: string;
  experience_years: number;
  skills: Record<string, { level?: string; demand?: string; growth?: string }>;
  risk_score: number;
  readiness_score: number;
};

export type CreateUserRequest = {
  name: string;
  email: string;
  location: string;
  profession: string;
  experience_years: number;
  skills?: Record<string, { level?: string; demand?: string; growth?: string }>;
  risk_score?: number;
  readiness_score?: number;
};

export type UpdateUserRequest = Partial<CreateUserRequest>;

export type UserIntakeRequest = {
  user_id: string;
  raw_text: string;
};

const apiBaseUrl = import.meta.env.VITE_AI_API_BASE_URL ?? 'http://127.0.0.1:8000';

export async function postContextChat(payload: ContextChatRequest): Promise<ContextChatResponse> {
  const response = await fetch(`${apiBaseUrl}/ai/context-chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`AI request failed with status ${response.status}`);
  }

  const data = (await response.json()) as ContextChatResponse;
  return {
    response: data.response ?? '',
    insight: data.insight ?? '',
    reason: data.reason ?? '',
    actions: Array.isArray(data.actions) ? data.actions : [],
  };
}

export async function postAIChat(payload: AIChatRequest): Promise<ContextChatResponse> {
  const response = await fetch(`${apiBaseUrl}/ai/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      message: payload.message,
      context: payload.context ?? 'general',
      user_data: payload.user_data ?? { profile: {}, skills: [], risk: {}, opportunities: [] },
    }),
  });

  if (!response.ok) {
    throw new Error(`AI chat request failed with status ${response.status}`);
  }

  const data = (await response.json()) as ContextChatResponse;
  return {
    response: data.response ?? '',
    insight: data.insight ?? '',
    reason: data.reason ?? '',
    actions: Array.isArray(data.actions) ? data.actions : [],
  };
}

async function postJobsEndpoint<T>(path: string, payload: JobAIRequest): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`AI request failed with status ${response.status}`);
  }

  return (await response.json()) as T;
}

export async function postJobSimulation(payload: JobAIRequest): Promise<JobSimulationResponse> {
  return postJobsEndpoint<JobSimulationResponse>('/jobs/simulate', payload);
}

export async function postSkillGap(payload: JobAIRequest): Promise<SkillGapResponse> {
  return postJobsEndpoint<SkillGapResponse>('/jobs/skill-gap', payload);
}

export async function postUpskillPath(payload: JobAIRequest): Promise<UpskillPathResponse> {
  return postJobsEndpoint<UpskillPathResponse>('/jobs/upskill-path', payload);
}

export async function getUserProfile(userId: string): Promise<PublicUserProfileResponse> {
  const response = await fetch(`${apiBaseUrl}/user/profile/${userId}`);
  if (!response.ok) {
    throw new Error(`Profile request failed with status ${response.status}`);
  }
  return (await response.json()) as PublicUserProfileResponse;
}

export async function postRecommendLocations(payload: MapRecommendationRequest): Promise<MapRecommendation[]> {
  const response = await fetch(`${apiBaseUrl}/map/recommend-locations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Map recommendation request failed with status ${response.status}`);
  }
  return (await response.json()) as MapRecommendation[];
}

export async function getHeatmapData(): Promise<HeatmapDataResponse> {
  const response = await fetch(`${apiBaseUrl}/map/heatmap-data`);
  if (!response.ok) {
    throw new Error(`Heatmap request failed with status ${response.status}`);
  }
  return (await response.json()) as HeatmapDataResponse;
}

export async function getPolicySkillGap(): Promise<PolicySkillGapItem[]> {
  const response = await fetch(`${apiBaseUrl}/policy/skill-gap`);
  if (!response.ok) {
    throw new Error(`Policy skill gap request failed with status ${response.status}`);
  }
  return (await response.json()) as PolicySkillGapItem[];
}

export async function getPolicyRiskClusters(): Promise<PolicyRiskClusterItem[]> {
  const response = await fetch(`${apiBaseUrl}/policy/risk-clusters`);
  if (!response.ok) {
    throw new Error(`Policy risk clusters request failed with status ${response.status}`);
  }
  return (await response.json()) as PolicyRiskClusterItem[];
}

export async function postPolicySimulation(payload: PolicySimulationRequest): Promise<PolicySimulationResponse> {
  const response = await fetch(`${apiBaseUrl}/policy/simulate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Policy simulation request failed with status ${response.status}`);
  }
  return (await response.json()) as PolicySimulationResponse;
}

export async function postProfileUpdateAI(payload: ProfileUpdateAIRequest): Promise<ProfileUpdateAIResponse> {
  const response = await fetch(`${apiBaseUrl}/profile/update-ai`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Profile update AI request failed with status ${response.status}`);
  }
  return (await response.json()) as ProfileUpdateAIResponse;
}

export async function postFutureAnalyze(payload: FutureAnalyzeRequest): Promise<FutureAnalyzeResponse> {
  const response = await fetch(`${apiBaseUrl}/future/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Future analyze request failed with status ${response.status}`);
  }
  return (await response.json()) as FutureAnalyzeResponse;
}

export async function createUser(payload: CreateUserRequest): Promise<DBUserRecord> {
  const response = await fetch(`${apiBaseUrl}/user/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Create user failed with status ${response.status}`);
  }
  return (await response.json()) as DBUserRecord;
}

export async function getUserById(userId: string): Promise<DBUserRecord> {
  const response = await fetch(`${apiBaseUrl}/user/${userId}`);
  if (!response.ok) {
    throw new Error(`Get user failed with status ${response.status}`);
  }
  return (await response.json()) as DBUserRecord;
}

export async function updateUser(userId: string, payload: UpdateUserRequest): Promise<DBUserRecord> {
  const response = await fetch(`${apiBaseUrl}/user/${userId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`Update user failed with status ${response.status}`);
  }
  return (await response.json()) as DBUserRecord;
}

export async function postUserIntake(payload: UserIntakeRequest): Promise<DBUserRecord> {
  const response = await fetch(`${apiBaseUrl}/user/intake`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error(`User intake failed with status ${response.status}`);
  }
  return (await response.json()) as DBUserRecord;
}

