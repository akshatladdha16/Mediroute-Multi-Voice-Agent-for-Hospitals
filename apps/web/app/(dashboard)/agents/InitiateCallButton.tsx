"use client";

import { useState } from "react";
import { Phone, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function InitiateCallButton() {
  const [open, setOpen]       = useState(false);
  const [mobile, setMobile]   = useState("");
  const [name, setName]       = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult]   = useState<string | null>(null);

  const handleCall = async () => {
    if (!mobile || !name) return;
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch("/api/calls/initiate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mobile_number: mobile, patient_name: name }),
      });
      const data = await res.json();
      if (res.ok) {
        setResult(`✓ Reception calling ${name} — ID: ${data.call_id ?? "pending"}`);
      } else {
        setResult(`✗ ${data.error ?? "Failed to initiate call"}`);
      }
    } catch {
      setResult("✗ Network error");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => { setOpen(false); setResult(null); setMobile(""); setName(""); };

  return (
    <>
      <Button onClick={() => setOpen(true)} className="gap-2">
        <Phone className="h-4 w-4" />
        Call Patient
      </Button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <Card className="w-full max-w-sm mx-4">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base">Call Patient via Reception</CardTitle>
                  <p className="text-xs text-gray-400 mt-0.5">Reception will route automatically based on the patient's concern</p>
                </div>
                <button onClick={handleClose}>
                  <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
                </button>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-600">Patient Name</label>
                <input
                  className="mt-1 w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="e.g. Rohit Sharma"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600">Mobile Number (E.164)</label>
                <input
                  className="mt-1 w-full rounded-md border border-gray-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-400"
                  placeholder="+919876543210"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                />
              </div>

              {result && (
                <p className={`text-xs rounded-md px-3 py-2 ${result.startsWith("✓") ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"}`}>
                  {result}
                </p>
              )}

              <Button
                className="w-full gap-2"
                onClick={handleCall}
                disabled={loading || !mobile || !name}
              >
                <Phone className="h-4 w-4" />
                {loading ? "Calling…" : "Connect to Reception"}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </>
  );
}
