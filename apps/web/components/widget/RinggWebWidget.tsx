"use client";

import { useEffect } from "react";
import { generateSessionId } from "@/lib/utils";

declare global {
  interface Window {
    loadAgent?: (config: RinggWidgetConfig) => void;
  }
}

interface RinggWidgetConfig {
  agentId: string;
  xApiKey: string;
  defaultTab?: string;
  title?: string;
  description?: string;
  variables?: Record<string, string>;
  widgetPosition?: {
    triggerPlacement?: string;
    triggerAlignment?: string;
  };
}

export function RinggWebWidget() {
  useEffect(() => {
    const agentId = process.env.NEXT_PUBLIC_RECEPTION_AGENT_ID;
    const apiKey = process.env.NEXT_PUBLIC_RINGG_API_KEY;

    if (!agentId || !apiKey) {
      console.warn("RinggWebWidget: Missing NEXT_PUBLIC_RECEPTION_AGENT_ID or NEXT_PUBLIC_RINGG_API_KEY");
      return;
    }

    // Load Ringg embed SDK
    const script = document.createElement("script");
    script.src = "https://cdn.desivocal.com/agents/embed.js";
    script.async = true;
    script.onload = () => {
      if (typeof window.loadAgent === "function") {
        window.loadAgent({
          agentId,
          xApiKey: apiKey,
          defaultTab: "audio",
          title: "City General Hospital",
          description: "Speak to our AI receptionist 24/7",
          variables: {
            session_id: generateSessionId(),
          },
          widgetPosition: {
            triggerPlacement: "fixed",
            triggerAlignment: "bottom-right",
          },
        });
      }
    };
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  return null; // Widget renders itself via the SDK
}
