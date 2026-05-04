#!/usr/bin/env npx tsx
// scripts/seed-kb.ts
// Uploads knowledge base documents to each department Ringg agent
// Usage: npx tsx scripts/seed-kb.ts

import "dotenv/config";

const RINGG_BASE_URL =
  process.env.RINGG_BASE_URL ?? "https://prod-api.ringg.ai/ca/api/v0";
const RINGG_API_KEY = process.env.RINGG_API_KEY ?? "";

const KB_CONTENT: Record<string, Array<{ filename: string; content: string }>> = {
  CARDIOLOGY_AGENT_ID: [
    {
      filename: "cardiology-faqs.md",
      content: `# Cardiology FAQs
## What is an ECG?
An ECG (Electrocardiogram) records the electrical activity of your heart. It takes about 5 minutes and is painless.
## How should I prepare for an ECG?
- Avoid applying lotions or oils to your chest on the day of the test.
- Wear comfortable, loose-fitting clothing.
- Avoid smoking for 3 hours before the test.
## What is an Echocardiogram?
An echocardiogram uses sound waves to create pictures of your heart. It shows the heart's size, shape, and how well it's working.
## What are symptoms of a heart attack?
- Chest pain or pressure
- Pain radiating to the arm, jaw, or back
- Shortness of breath
- Nausea or sweating
**EMERGENCY: Call 112 immediately if you have these symptoms.**`,
    },
    {
      filename: "cardiology-team.md",
      content: `# Cardiology Team
## Dr. Priya Sharma (Head of Cardiology)
Specialisation: Interventional Cardiology, Angioplasty
OPD: Monday, Wednesday, Friday — 9 AM to 1 PM
## Dr. Arun Mehta
Specialisation: Electrophysiology, Pacemaker Implants
OPD: Tuesday, Thursday — 10 AM to 2 PM`,
    },
  ],
  NEPHROLOGY_AGENT_ID: [
    {
      filename: "nephrology-faqs.md",
      content: `# Nephrology FAQs
## What does creatinine level mean?
Creatinine is a waste product filtered by the kidneys. Normal range: 0.7–1.3 mg/dL for men, 0.5–1.1 mg/dL for women. High levels may indicate kidney disease.
## What is dialysis?
Dialysis is a treatment that removes waste products and excess fluid from the blood when the kidneys can no longer do this. We offer both haemodialysis and peritoneal dialysis.
## Dialysis Schedule
Haemodialysis: Monday, Wednesday, Friday — 7 AM to 7 PM (3 shifts)
Tuesday, Thursday, Saturday — 7 AM to 7 PM (3 shifts)
## Kidney-Friendly Diet Tips
- Limit potassium: avoid bananas, oranges, potatoes
- Limit phosphorus: avoid dairy, nuts, cola drinks
- Control fluid intake as advised by your nephrologist`,
    },
  ],
  GP_AGENT_ID: [
    {
      filename: "gp-faqs.md",
      content: `# General Physician FAQs
## OPD Timings
Monday to Saturday: 8 AM to 2 PM (Morning OPD)
Monday to Friday: 5 PM to 8 PM (Evening OPD)
## Common Ailments We See
- Fever and flu
- Cold and cough
- Headaches and migraines
- Stomach issues (acidity, IBS)
- General fatigue
## Prescription Renewal Process
1. Call our helpline or visit the OPD
2. Provide your patient ID and current medication list
3. The doctor reviews and renews if appropriate (usually within 24 hours)
4. Collect prescription from the pharmacy counter`,
    },
  ],
  HEPATOLOGY_AGENT_ID: [
    {
      filename: "hepatology-faqs.md",
      content: `# Hepatology FAQs
## What is a Liver Function Test (LFT)?
LFT is a blood test that checks how well your liver is working. Key markers include ALT, AST, bilirubin, albumin, and ALP.
## Normal LFT Values
- ALT: 7–56 U/L
- AST: 10–40 U/L
- Total Bilirubin: 0.2–1.2 mg/dL
- Albumin: 3.4–5.4 g/dL
## Liver Biopsy Preparation
- Avoid blood thinners (aspirin, warfarin) 7 days before
- Fast for 6 hours before the procedure
- Arrange for someone to drive you home
## Hepatitis Information
- Hepatitis A: Spread via contaminated food/water. Vaccination available.
- Hepatitis B: Spread via blood/body fluids. Vaccination available.
- Hepatitis C: Spread via blood. No vaccine; treatable with antivirals.`,
    },
  ],
  FINANCE_AGENT_ID: [
    {
      filename: "finance-faqs.md",
      content: `# Finance & Billing FAQs
## How to Get Your Bill
Bills are available:
- At the billing counter (Ground Floor, Block A)
- Online via the patient portal
- By calling this helpline
## Empanelled Insurance Providers
Star Health, United India, Oriental Insurance, New India Assurance, ICICI Lombard, Bajaj Allianz, HDFC ERGO, Religare Health, Aditya Birla Health, Government: CGHS, ECHS, Ayushman Bharat (PMJAY)
## Payment Options
- Cash, card (debit/credit), UPI, net banking
- EMI available for bills above ₹50,000 (via HDFC, ICICI, Axis Bank)
## Insurance Claim Process
1. Inform the billing team at admission
2. Submit insurance card and pre-auth forms
3. Hospital liaises directly with TPA for cashless
4. For reimbursement: submit original bills + discharge summary`,
    },
  ],
};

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
    throw new Error(`${path} → ${res.status}: ${err}`);
  }
  return res.json();
}

async function main() {
  console.log("📚  MediRoute Knowledge Base Seeder\n");

  for (const [envKey, docs] of Object.entries(KB_CONTENT)) {
    const agentId = process.env[envKey];
    if (!agentId) {
      console.log(`  ⚠️  ${envKey} not set — skipping`);
      continue;
    }

    // Create KB
    process.stdout.write(`  Creating KB for ${envKey}... `);
    const kb = await ringgPost("/public/knowledge-base", {
      name: `${envKey.replace("_AGENT_ID", "")} Knowledge Base`,
      agent_id: agentId,
    });
    const kbId = kb.kb_id ?? kb.id;
    console.log(`✅  kb_id=${kbId}`);

    // Upload docs
    for (const doc of docs) {
      process.stdout.write(`    Uploading ${doc.filename}... `);
      await ringgPost(`/public/knowledge-base/${kbId}/document`, {
        content: doc.content,
        filename: doc.filename,
      });
      console.log("✅");
    }
  }

  console.log("\n✅  Knowledge bases seeded successfully.");
}

main().catch(console.error);
