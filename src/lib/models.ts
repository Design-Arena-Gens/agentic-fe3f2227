export type UUID = string;

export type Sex = "male" | "female" | "other";

export interface ClientProfile {
  id: UUID;
  firstName: string;
  lastName: string;
  email?: string;
  avatarUrl?: string;
  sex?: Sex;
  dateOfBirth?: string; // ISO string
  heightCm?: number;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface ProgressEntry {
  id: UUID;
  clientId: UUID;
  date: string; // ISO date (yyyy-mm-dd)
  weightKg?: number;
  bodyFatPct?: number;
  workoutsCompleted?: number;
  steps?: number;
  calories?: number;
  notes?: string;
  createdAt: string; // ISO string
}

export interface ProgramGoal {
  description: string;
  targetDate?: string; // ISO string
  targetWeightKg?: number;
  targetBodyFatPct?: number;
  weeklyWorkoutTarget?: number;
  dailyStepTarget?: number;
}

export interface ClientRecord {
  profile: ClientProfile;
  goals?: ProgramGoal;
}

export interface Database {
  clients: Record<UUID, ClientRecord>;
  progressByClient: Record<UUID, ProgressEntry[]>;
  createdAt: string;
  updatedAt: string;
  version: number;
}

export const DB_VERSION = 1;

export function fullName(profile: ClientProfile): string {
  return `${profile.firstName} ${profile.lastName}`.trim();
}

export function todayIsoDate(): string {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function generateId(): UUID {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    // @ts-ignore - Node/Browser crypto
    return (crypto as any).randomUUID();
  }
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
