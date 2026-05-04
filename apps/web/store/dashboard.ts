// Zustand store for live dashboard state
import { create } from "zustand";
import type { DepartmentKey } from "@/lib/ringg/agents";

export interface AgentState {
  id: string;
  ringgId: string | null;
  name: string;
  department: string;
  status: "ONLINE" | "BUSY" | "IDLE" | "OFFLINE";
}

export interface LiveSession {
  sessionId: string;
  patientName: string | null;
  currentDepartment: DepartmentKey | null;
  routingHistory: DepartmentKey[];
  state: string;
  startedAt: string;
  duration: number; // seconds since start
}

interface DashboardStore {
  agents: AgentState[];
  liveSessions: LiveSession[];
  totalCallsToday: number;
  avgHandleTime: number;
  sseConnected: boolean;

  setAgents: (agents: AgentState[]) => void;
  updateAgentStatus: (department: string, status: AgentState["status"]) => void;
  upsertLiveSession: (session: Partial<LiveSession> & { sessionId: string }) => void;
  removeSession: (sessionId: string) => void;
  setMetrics: (metrics: { totalCallsToday?: number; avgHandleTime?: number }) => void;
  setSseConnected: (connected: boolean) => void;
}

export const useDashboardStore = create<DashboardStore>((set) => ({
  agents: [],
  liveSessions: [],
  totalCallsToday: 0,
  avgHandleTime: 0,
  sseConnected: false,

  setAgents: (agents) => set({ agents }),

  updateAgentStatus: (department, status) =>
    set((state) => ({
      agents: state.agents.map((a) =>
        a.department === department ? { ...a, status } : a
      ),
    })),

  upsertLiveSession: (incoming) =>
    set((state) => {
      const idx = state.liveSessions.findIndex(
        (s) => s.sessionId === incoming.sessionId
      );
      if (idx >= 0) {
        const updated = [...state.liveSessions];
        updated[idx] = { ...updated[idx], ...incoming };
        return { liveSessions: updated };
      }
      return {
        liveSessions: [
          ...state.liveSessions,
          {
            sessionId: incoming.sessionId,
            patientName: incoming.patientName ?? null,
            currentDepartment: incoming.currentDepartment ?? null,
            routingHistory: incoming.routingHistory ?? [],
            state: incoming.state ?? "reception",
            startedAt: incoming.startedAt ?? new Date().toISOString(),
            duration: incoming.duration ?? 0,
          },
        ],
      };
    }),

  removeSession: (sessionId) =>
    set((state) => ({
      liveSessions: state.liveSessions.filter(
        (s) => s.sessionId !== sessionId
      ),
    })),

  setMetrics: (metrics) =>
    set((state) => ({
      totalCallsToday: metrics.totalCallsToday ?? state.totalCallsToday,
      avgHandleTime: metrics.avgHandleTime ?? state.avgHandleTime,
    })),

  setSseConnected: (connected) => set({ sseConnected: connected }),
}));
