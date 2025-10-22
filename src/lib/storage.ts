"use client";

import { DB_VERSION, Database, ProgramGoal, ProgressEntry, UUID, ClientProfile, ClientRecord } from "./models";

const STORAGE_KEY = "fitness-db-v1";

let memoryDb: Database | null = null;

function nowIso(): string {
  return new Date().toISOString();
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function createEmptyDb(): Database {
  const timestamp = nowIso();
  return {
    clients: {},
    progressByClient: {},
    createdAt: timestamp,
    updatedAt: timestamp,
    version: DB_VERSION,
  };
}

export function loadDb(): Database {
  const storage = getStorage();
  if (!storage) return memoryDb ?? (memoryDb = createEmptyDb());
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) return createAndPersistDb();
  try {
    const db = JSON.parse(raw) as Database;
    if (!db.version || db.version !== DB_VERSION) return createAndPersistDb();
    memoryDb = db;
    return db;
  } catch {
    return createAndPersistDb();
  }
}

function createAndPersistDb(): Database {
  const db = createEmptyDb();
  saveDb(db);
  return db;
}

export function saveDb(db: Database): void {
  const storage = getStorage();
  db.updatedAt = nowIso();
  memoryDb = db;
  if (!storage) return;
  storage.setItem(STORAGE_KEY, JSON.stringify(db));
}

export function seedIfEmpty(): void {
  const db = loadDb();
  if (Object.keys(db.clients).length > 0) return;
  const alice: ClientProfile = {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    firstName: "Alice",
    lastName: "Rivera",
    email: "alice@example.com",
    sex: "female",
    heightCm: 168,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  const bob: ClientProfile = {
    id: crypto.randomUUID?.() ?? Math.random().toString(36).slice(2),
    firstName: "Bob",
    lastName: "Khan",
    email: "bob@example.com",
    sex: "male",
    heightCm: 180,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  };
  db.clients[alice.id] = { profile: alice, goals: { description: "Fat loss", weeklyWorkoutTarget: 4, dailyStepTarget: 8000, targetWeightKg: 62 } };
  db.clients[bob.id] = { profile: bob, goals: { description: "Hypertrophy", weeklyWorkoutTarget: 5, dailyStepTarget: 7000 } };
  db.progressByClient[alice.id] = [
    { id: crypto.randomUUID?.() ?? "p1", clientId: alice.id, date: new Date(Date.now() - 6*86400000).toISOString().slice(0,10), weightKg: 68.5, workoutsCompleted: 3, steps: 7500, createdAt: nowIso() },
    { id: crypto.randomUUID?.() ?? "p2", clientId: alice.id, date: new Date(Date.now() - 3*86400000).toISOString().slice(0,10), weightKg: 67.9, workoutsCompleted: 4, steps: 8200, createdAt: nowIso() },
  ];
  db.progressByClient[bob.id] = [
    { id: crypto.randomUUID?.() ?? "p3", clientId: bob.id, date: new Date(Date.now() - 5*86400000).toISOString().slice(0,10), weightKg: 79.0, workoutsCompleted: 5, steps: 6900, createdAt: nowIso() },
  ];
  saveDb(db);
}

export function listClients(): ClientRecord[] {
  const db = loadDb();
  return Object.values(db.clients).sort((a, b) => a.profile.firstName.localeCompare(b.profile.firstName));
}

export function getClient(clientId: UUID): ClientRecord | undefined {
  const db = loadDb();
  return db.clients[clientId];
}

export function upsertClient(input: Partial<ClientProfile> & { firstName: string; lastName: string; id?: UUID }, goals?: ProgramGoal): ClientProfile {
  const db = loadDb();
  const id = input.id ?? (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2));
  const existing = db.clients[id]?.profile;
  const profile: ClientProfile = {
    id,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email ?? existing?.email,
    avatarUrl: input.avatarUrl ?? existing?.avatarUrl,
    sex: input.sex ?? existing?.sex,
    dateOfBirth: input.dateOfBirth ?? existing?.dateOfBirth,
    heightCm: input.heightCm ?? existing?.heightCm,
    createdAt: existing?.createdAt ?? nowIso(),
    updatedAt: nowIso(),
  };
  db.clients[id] = { profile, goals: goals ?? db.clients[id]?.goals };
  if (!db.progressByClient[id]) db.progressByClient[id] = [];
  saveDb(db);
  return profile;
}

export function deleteClient(clientId: UUID): void {
  const db = loadDb();
  delete db.clients[clientId];
  delete db.progressByClient[clientId];
  saveDb(db);
}

export function addProgress(entry: Omit<ProgressEntry, "id" | "createdAt"> & { id?: string }): ProgressEntry {
  const db = loadDb();
  const id = entry.id ?? (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2));
  const created: ProgressEntry = { ...entry, id, createdAt: nowIso() };
  if (!db.progressByClient[entry.clientId]) db.progressByClient[entry.clientId] = [];
  db.progressByClient[entry.clientId].push(created);
  db.progressByClient[entry.clientId].sort((a, b) => a.date.localeCompare(b.date));
  saveDb(db);
  return created;
}

export function getProgress(clientId: UUID): ProgressEntry[] {
  const db = loadDb();
  return (db.progressByClient[clientId] ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
}
