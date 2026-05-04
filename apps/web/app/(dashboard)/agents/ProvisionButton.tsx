"use client";

import { useState } from "react";
import { RefreshCw, Rocket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

export function ProvisionButton({ className }: { className?: string }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const router = useRouter();

  const handleProvision = async () => {
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/agents/provision", { method: "POST" });
      const data = await res.json();
      const ok = data.results?.filter((r: { status: string }) => r.status === "ok").length ?? 0;
      setResult(`${ok}/6 agents provisioned`);
      router.refresh();
    } catch (err) {
      setResult("Provisioning failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Button onClick={handleProvision} disabled={loading} className="gap-2">
        {loading ? (
          <RefreshCw className="h-4 w-4 animate-spin" />
        ) : (
          <Rocket className="h-4 w-4" />
        )}
        {loading ? "Provisioning..." : "Provision All Agents"}
      </Button>
      {result && (
        <span className="text-xs text-gray-500">{result}</span>
      )}
    </div>
  );
}
