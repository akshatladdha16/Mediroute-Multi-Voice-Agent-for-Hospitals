"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { LiveSession } from "@/store/dashboard";

const DEPT_POSITIONS: Record<string, { x: number; y: number; label: string; color: string }> = {
  reception: { x: 240, y: 40, label: "Reception", color: "#6366f1" },
  cardiology: { x: 80, y: 160, label: "Cardiology", color: "#ef4444" },
  nephrology: { x: 200, y: 160, label: "Nephrology", color: "#3b82f6" },
  general_physician: { x: 320, y: 160, label: "Gen. Physician", color: "#22c55e" },
  hepatology: { x: 440, y: 160, label: "Hepatology", color: "#f59e0b" },
  finance: { x: 320, y: 260, label: "Finance", color: "#8b5cf6" },
};

const NODE_R = 28;

interface LiveCallMapProps {
  sessions: LiveSession[];
}

export function LiveCallMap({ sessions }: LiveCallMapProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const activeDepts = new Set<string>(
    sessions.flatMap((s) => s.routingHistory as string[]).concat(
      sessions.map((s) => s.currentDepartment ?? "reception").filter(Boolean) as string[]
    )
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = 560 * dpr;
    canvas.height = 340 * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, 560, 340);

    // Draw edges from reception to each dept
    const reception = DEPT_POSITIONS.reception;
    Object.entries(DEPT_POSITIONS).forEach(([key, pos]) => {
      if (key === "reception") return;
      const isActive = activeDepts.has(key);
      ctx.beginPath();
      ctx.moveTo(reception.x, reception.y + NODE_R);
      ctx.lineTo(pos.x, pos.y - NODE_R);
      ctx.strokeStyle = isActive ? pos.color + "80" : "#e5e7eb";
      ctx.lineWidth = isActive ? 2.5 : 1.5;
      ctx.setLineDash(isActive ? [] : [4, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Draw nodes
    Object.entries(DEPT_POSITIONS).forEach(([key, pos]) => {
      const isActive = activeDepts.has(key);
      const isBusy = sessions.some((s) => s.currentDepartment === key);

      // Outer glow if active
      if (isBusy) {
        ctx.beginPath();
        ctx.arc(pos.x, pos.y, NODE_R + 6, 0, Math.PI * 2);
        ctx.fillStyle = pos.color + "20";
        ctx.fill();
      }

      // Node circle
      ctx.beginPath();
      ctx.arc(pos.x, pos.y, NODE_R, 0, Math.PI * 2);
      ctx.fillStyle = isActive ? pos.color : "#f3f4f6";
      ctx.fill();
      ctx.strokeStyle = isActive ? pos.color : "#d1d5db";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      ctx.fillStyle = isActive ? "#ffffff" : "#6b7280";
      ctx.font = `${isActive ? "600" : "400"} 10px Inter, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const lines = pos.label.split(" ");
      if (lines.length === 1) {
        ctx.fillText(pos.label, pos.x, pos.y);
      } else {
        ctx.fillText(lines[0], pos.x, pos.y - 6);
        ctx.fillText(lines[1], pos.x, pos.y + 6);
      }

      // Session count badge
      const sessionCount = sessions.filter(
        (s) => s.currentDepartment === key || s.sessionId === key
      ).length;
      if (sessionCount > 0) {
        ctx.beginPath();
        ctx.arc(pos.x + NODE_R - 4, pos.y - NODE_R + 4, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(pos.x + NODE_R - 4, pos.y - NODE_R + 4, 7, 0, Math.PI * 2);
        ctx.fillStyle = pos.color;
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 8px Inter, sans-serif";
        ctx.fillText(String(sessionCount), pos.x + NODE_R - 4, pos.y - NODE_R + 4);
      }
    });
  }, [sessions, activeDepts]);

  return (
    <div className="relative flex justify-center">
      <canvas
        ref={canvasRef}
        style={{ width: 560, height: 340 }}
        className="rounded-lg"
      />
      {sessions.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <p className="text-sm text-gray-400">No active calls</p>
        </div>
      )}
    </div>
  );
}
