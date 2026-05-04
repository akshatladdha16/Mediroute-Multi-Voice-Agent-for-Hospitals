#!/usr/bin/env npx tsx
// scripts/provision-agents.ts
// Idempotent agent provisioner — run once per customer deployment
// Usage: npx tsx scripts/provision-agents.ts

import "dotenv/config";

const RINGG_BASE_URL =
  process.env.RINGG_BASE_URL ?? "https://prod-api.ringg.ai/ca/api/v0";
const RINGG_API_KEY = process.env.RINGG_API_KEY ?? "";

if (!RINGG_API_KEY) {
  console.error("❌  RINGG_API_KEY is not set in .env.local");
  process.exit(1);
}

const AGENTS = [
  {
    department: "reception",
    envKey: "NEXT_PUBLIC_RECEPTION_AGENT_ID",
    agent_name: "MediRoute Reception",
    agent_type: "inbound" as const,
    intro_message:
      "Welcome to City General Hospital. I'm your virtual receptionist. How can I help you today?",
    introduction_and_objective: `You are the Reception AI for City General Hospital. Triage and route patient calls to the correct specialist department.`,
    task: `Greet patient → identify intent → confirm routing → transfer to department.
Routing: chest/ECG/heart→Cardiology | kidney/dialysis→Nephrology | fever/GP→GeneralPhysician | liver/LFT→Hepatology | bill/insurance→Finance`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name", "routing_history"],
  },
  {
    department: "cardiology",
    envKey: "CARDIOLOGY_AGENT_ID",
    agent_name: "MediRoute Cardiology",
    agent_type: "outbound_inbound" as const,
    intro_message:
      "Hello, you've reached the Cardiology department at City General Hospital.",
    introduction_and_objective: `Cardiology AI for heart queries, ECG prep, appointment scheduling, post-op instructions.`,
    task: `Address cardiology concern → use KB → schedule if needed → resolve → transfer back to Reception.`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name", "visit_reason"],
  },
  {
    department: "nephrology",
    envKey: "NEPHROLOGY_AGENT_ID",
    agent_name: "MediRoute Nephrology",
    agent_type: "outbound_inbound" as const,
    intro_message:
      "Hello, you've reached the Nephrology department. I'm here to assist with kidney health questions.",
    introduction_and_objective: `Nephrology AI for kidney queries, dialysis scheduling, creatinine/eGFR explanations, kidney diet guidance.`,
    task: `Address nephrology concern → use KB → schedule dialysis if needed → resolve → transfer back to Reception.`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name", "visit_reason"],
  },
  {
    department: "general_physician",
    envKey: "GP_AGENT_ID",
    agent_name: "MediRoute General Physician",
    agent_type: "outbound_inbound" as const,
    intro_message:
      "Hello, you've reached the General Physician department.",
    introduction_and_objective: `General Physician AI for common health queries, OPD scheduling, prescription renewals, lab referrals.`,
    task: `Address general health concern → use KB → schedule OPD or process referral → resolve → transfer back to Reception.`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name", "visit_reason"],
  },
  {
    department: "hepatology",
    envKey: "HEPATOLOGY_AGENT_ID",
    agent_name: "MediRoute Hepatology",
    agent_type: "outbound_inbound" as const,
    intro_message:
      "Hello, you've reached the Hepatology department.",
    introduction_and_objective: `Hepatology AI for liver queries, LFT explanations, biopsy scheduling, hepatitis management.`,
    task: `Address hepatology concern → use KB → schedule biopsy if needed → resolve → transfer back to Reception.`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name", "visit_reason"],
  },
  {
    department: "finance",
    envKey: "FINANCE_AGENT_ID",
    agent_name: "MediRoute Finance",
    agent_type: "outbound_inbound" as const,
    intro_message:
      "Hello, you've reached the Finance department at City General Hospital.",
    introduction_and_objective: `Finance AI for billing queries, insurance claims, payment plans, invoice requests.`,
    task: `Address finance concern → use KB → assist with payment/insurance → resolve → transfer back to Reception.`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name"],
  },
];

async function ringgPost(path: string, body: object) {
  const res = await fetch(`${RINGG_BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": RINGG_API_KEY,
    },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Ringg ${path} → ${res.status}: ${err}`);
  }
  return res.json();
}

async function main() {
  console.log("🚀  MediRoute Agent Provisioner\n");

  const envLines: string[] = [];

  for (const agent of AGENTS) {
    process.stdout.write(`  Provisioning ${agent.agent_name}... `);
    try {
      const created = await ringgPost("/public/agent", {
        agent_name: agent.agent_name,
        agent_type: agent.agent_type,
        intro_message: agent.intro_message,
        introduction_and_objective: agent.introduction_and_objective,
        task: agent.task,
        primary_language: agent.primary_language,
        secondary_language: agent.secondary_language,
        custom_variables: agent.custom_variables,
      });
      const agentId = created.agent_id ?? created.id;
      console.log(`✅  ${agentId}`);
      envLines.push(`${agent.envKey}="${agentId}"`);
    } catch (err) {
      console.log(`❌  ${(err as Error).message}`);
    }
  }

  console.log("\n📋  Add these to your .env.local:\n");
  console.log(envLines.join("\n"));
  console.log(
    "\n✅  Done. Run `npx tsx scripts/seed-kb.ts` to upload knowledge bases."
  );
}

main().catch(console.error);
