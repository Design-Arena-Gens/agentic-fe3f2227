"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ClientProfile, ClientRecord, ProgramGoal, ProgressEntry, UUID } from "./models";
import { addProgress, deleteClient, getClient, getProgress, listClients, seedIfEmpty, upsertClient } from "./storage";

interface StoreContextType {
  clients: ClientRecord[];
  getClientById: (id: UUID) => ClientRecord | undefined;
  getProgressByClient: (id: UUID) => ProgressEntry[];
  createOrUpdateClient: (input: Partial<ClientProfile> & { firstName: string; lastName: string; id?: UUID }, goals?: ProgramGoal) => ClientProfile;
  removeClient: (id: UUID) => void;
  addProgressEntry: (entry: Omit<ProgressEntry, "id" | "createdAt">) => ProgressEntry;
  reload: () => void;
}

const StoreContext = createContext<StoreContextType | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [version, setVersion] = useState<number>(0);
  const [clients, setClients] = useState<ClientRecord[]>([]);

  const reload = useCallback(() => {
    setClients(listClients());
    setVersion((v) => v + 1);
  }, []);

  useEffect(() => {
    seedIfEmpty();
    reload();
  }, [reload]);

  const getClientById = useCallback((id: UUID) => getClient(id), []);
  const getProgressByClient = useCallback((id: UUID) => getProgress(id), []);

  const createOrUpdateClient = useCallback(
    (input: Partial<ClientProfile> & { firstName: string; lastName: string; id?: UUID }, goals?: ProgramGoal) => {
      const profile = upsertClient(input, goals);
      reload();
      return profile;
    },
    [reload]
  );

  const removeClientCb = useCallback((id: UUID) => {
    deleteClient(id);
    reload();
  }, [reload]);

  const addProgressEntry = useCallback((entry: Omit<ProgressEntry, "id" | "createdAt">) => {
    const created = addProgress(entry);
    reload();
    return created;
  }, [reload]);

  const value = useMemo<StoreContextType>(() => ({
    clients,
    getClientById,
    getProgressByClient,
    createOrUpdateClient,
    removeClient: removeClientCb,
    addProgressEntry,
    reload,
  }), [clients, getClientById, getProgressByClient, createOrUpdateClient, removeClientCb, addProgressEntry, reload, version]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextType {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used within StoreProvider");
  return ctx;
}
