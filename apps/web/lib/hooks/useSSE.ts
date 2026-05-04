"use client";

import { useEffect } from "react";
import { useDashboardStore } from "@/store/dashboard";

export function useSSE() {
  const { upsertLiveSession, removeSession, updateAgentStatus, setSseConnected } =
    useDashboardStore();

  useEffect(() => {
    let eventSource: EventSource | null = null;
    let retryTimeout: ReturnType<typeof setTimeout> | null = null;

    function connect() {
      eventSource = new EventSource("/api/sse");

      eventSource.onopen = () => {
        setSseConnected(true);
      };

      eventSource.onmessage = (e) => {
        try {
          const data = JSON.parse(e.data);

          switch (data.type) {
            case "session_update":
              if (data.state === "completed") {
                removeSession(data.sessionId);
              } else {
                upsertLiveSession({
                  sessionId: data.sessionId,
                  patientName: data.patientName,
                  currentDepartment: data.department,
                  state: data.state,
                });
              }
              if (data.department) {
                updateAgentStatus(
                  data.department.toUpperCase(),
                  data.state === "in_department" ? "BUSY" : "ONLINE"
                );
              }
              break;
          }
        } catch {
          // Ignore parse errors
        }
      };

      eventSource.onerror = () => {
        setSseConnected(false);
        eventSource?.close();
        // Reconnect after 3 seconds
        retryTimeout = setTimeout(connect, 3000);
      };
    }

    connect();

    return () => {
      eventSource?.close();
      if (retryTimeout) clearTimeout(retryTimeout);
      setSseConnected(false);
    };
  }, [upsertLiveSession, removeSession, updateAgentStatus, setSseConnected]);
}
