# MediRoute — Multi-Agent Healthcare Voice AI System
### Built on Ringg AI · Next.js · Kubernetes
> A Solutions Engineer portfolio project demonstrating enterprise-grade voice AI orchestration for healthcare

---

## 0. Executive Summary

**MediRoute** is a production-ready multi-agent voice AI system for hospitals and clinics. A patient calls one number. A Reception agent triages and routes the call to one of five specialist department agents (Cardiology, Nephrology, General Physician, Hepatology, Finance). Once the department resolves their part, control returns to Reception for follow-up or closure.

This project demonstrates three things simultaneously:
1. **Technical depth** — real Ringg AI agents with handoff logic, shared context, and routing intelligence
2. **Product intuition** — a live demo dashboard any enterprise stakeholder can understand in 30 seconds
3. **Deployment maturity** — a Kubernetes-native architecture that shows you can deploy voice agents for customers cheaply and repeatably

---

## 1. Agent Architecture

```
Incoming Call / Web Widget
         │
         ▼
┌─────────────────────┐
│   RECEPTION AGENT   │  ← Admin / Triage / Orchestrator
│   (Admin Layer)     │
└────────┬────────────┘
         │  Routes via intent classification
         │
    ┌────┴──────────────────────────────────────┐
    │         DEPARTMENT AGENTS                  │
    │                                            │
    │  ┌────────────┐   ┌────────────────────┐  │
    │  │  CARDIOLOGY│   │    NEPHROLOGY      │  │
    │  │   AGENT    │   │      AGENT         │  │
    │  └─────┬──────┘   └─────────┬──────────┘  │
    │        │                    │              │
    │  ┌─────┴──────┐   ┌─────────┴──────────┐  │
    │  │  GENERAL   │   │     HEPATOLOGY     │  │
    │  │ PHYSICIAN  │   │       AGENT        │  │
    │  │   AGENT    │   └────────────────────┘  │
    │  └─────┬──────┘                           │
    │        │         ┌────────────────────┐   │
    │        └────────►│   FINANCE AGENT    │   │
    │                  └────────────────────┘   │
    └───────────────────────────────────────────┘
         │
         │  All departments → return to Reception
         ▼
┌─────────────────────┐
│   RECEPTION AGENT   │  ← Post-resolution wrap-up, next steps
│   (Return Loop)     │
└─────────────────────┘
```

### 1.1 Agent Definitions

| Agent | Ringg Type | Responsibilities |
|---|---|---|
| **Reception** | `inbound` | Greet patient, identify intent, route to department, return wrap-up |
| **Cardiology** | `outbound_inbound` | Heart-related queries, appointment scheduling, ECG/echo prep, post-op instructions |
| **Nephrology** | `outbound_inbound` | Kidney function queries, dialysis scheduling, creatinine result explanations |
| **General Physician** | `outbound_inbound` | Fever/cold/general consultations, prescription renewals, lab referrals |
| **Hepatology** | `outbound_inbound` | Liver disease queries, biopsy scheduling, medication side-effects |
| **Finance** | `outbound_inbound` | Billing queries, insurance claims, payment plans, invoice requests |

### 1.2 Shared Context Object

Every agent handoff carries a `session_context` JSON object passed via Ringg's `custom_args_values`:

```json
{
  "session_id": "uuid-v4",
  "patient_name": "Ramesh Kumar",
  "mobile_number": "+919876543210",
  "visit_reason": "chest pain follow-up",
  "routing_history": ["reception", "cardiology"],
  "resolved_topics": ["ecg_appointment_booked"],
  "pending_topics": ["billing_query"],
  "call_started_at": "2025-05-01T10:30:00Z",
  "language": "en-IN"
}
```

### 1.3 Routing Logic

Reception uses intent classification via its prompt. Trigger keywords map to department agents:

| Intent Keywords | Routes To |
|---|---|
| chest pain, ECG, heart, pacemaker, BP | Cardiology |
| kidney, dialysis, creatinine, urine, nephro | Nephrology |
| fever, cold, general checkup, prescription | General Physician |
| liver, hepatitis, biopsy, jaundice, LFT | Hepatology |
| bill, payment, insurance, invoice, receipt | Finance |
| anything unresolved / multi-topic | Back to Reception |

---

## 2. Tech Stack

### 2.1 Frontend
| Layer | Technology | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router)** | SSR + API routes in one project |
| Styling | **Tailwind CSS v4** | Utility-first, no runtime overhead |
| Components | **shadcn/ui** | Accessible, customisable, production-grade |
| State | **Zustand** | Lightweight, no boilerplate |
| Real-time | **Server-Sent Events (SSE)** | Push call status updates to dashboard |
| Voice Widget | **Ringg AI Embed SDK** (`@desivocal/agents-cdn`) | Native Ringg web call widget |

### 2.2 Backend
| Layer | Technology | Why |
|---|---|---|
| API | **Next.js Route Handlers** | Co-located with frontend, no separate server needed for MVP |
| Agent Provisioning | **Ringg AI REST API** | Create/manage all 6 agents programmatically |
| Webhooks | **Next.js API route `/api/webhooks/ringg`** | Receive call events, drive handoff state machine |
| Session Store | **Redis (Upstash)** | Persist `session_context` across agent handoffs |
| Database | **PostgreSQL (Neon)** | Call history, agent configs, analytics |
| ORM | **Drizzle ORM** | Type-safe, lightweight |

### 2.3 Infrastructure (Kubernetes)
| Component | Technology | Why it matters for the SE role |
|---|---|---|
| Container Runtime | **Docker** | Each agent config as an immutable container |
| Orchestration | **Kubernetes (K8s)** | Scale agent deployments cheaply |
| Helm Chart | **Custom `mediroute` chart** | One-command deploy for new hospital customers |
| Ingress | **nginx-ingress** | Route `/api`, `/webhook`, and widget traffic |
| Secrets | **Kubernetes Secrets + Sealed Secrets** | API keys never in plaintext |
| CI/CD | **GitHub Actions** | Build → test → deploy on push |
| Monitoring | **Prometheus + Grafana** | Call volume, latency, agent error rates |
| Cost Layer | **KEDA (K8s Event Driven Autoscaler)** | Scale agent pods to zero when idle → minimal cost |

---

## 3. Project Structure

```
mediroute/
├── apps/
│   └── web/                          # Next.js app
│       ├── app/
│       │   ├── (dashboard)/
│       │   │   ├── page.tsx           # Live call monitor
│       │   │   ├── agents/page.tsx    # Agent management
│       │   │   ├── sessions/page.tsx  # Session history
│       │   │   └── analytics/page.tsx # Call analytics
│       │   ├── api/
│       │   │   ├── agents/
│       │   │   │   ├── provision/route.ts   # POST: create all 6 Ringg agents
│       │   │   │   └── [id]/route.ts        # GET/PATCH agent config
│       │   │   ├── webhooks/
│       │   │   │   └── ringg/route.ts       # Ringg webhook receiver
│       │   │   ├── sessions/
│       │   │   │   └── route.ts             # Session CRUD
│       │   │   └── handoff/
│       │   │       └── route.ts             # Routing logic API
│       │   └── layout.tsx
│       ├── components/
│       │   ├── dashboard/
│       │   │   ├── LiveCallMap.tsx      # Visual agent routing diagram
│       │   │   ├── AgentStatusCard.tsx  # Per-agent live status
│       │   │   ├── CallTimeline.tsx     # Session handoff timeline
│       │   │   └── MetricsBar.tsx       # Real-time KPIs
│       │   ├── agents/
│       │   │   ├── AgentConfigForm.tsx
│       │   │   └── AgentCard.tsx
│       │   └── widget/
│       │       └── RinggWebWidget.tsx   # Embedded Ringg voice widget
│       └── lib/
│           ├── ringg/
│           │   ├── client.ts            # Ringg API wrapper
│           │   ├── agents.ts            # Agent definitions + prompts
│           │   └── handoff.ts           # State machine for routing
│           ├── redis.ts
│           └── db/
│               ├── schema.ts
│               └── queries.ts
│
├── k8s/                              # Kubernetes manifests
│   ├── namespace.yaml
│   ├── deployments/
│   │   ├── web.yaml
│   │   └── redis.yaml
│   ├── services/
│   ├── ingress.yaml
│   ├── secrets/
│   │   └── ringg-secrets.yaml        # Sealed secret
│   ├── hpa.yaml                      # Horizontal Pod Autoscaler
│   └── keda-scaledobject.yaml        # Scale to zero
│
├── helm/
│   └── mediroute/                    # Helm chart for customer deployment
│       ├── Chart.yaml
│       ├── values.yaml               # Customer-overridable config
│       └── templates/
│
├── scripts/
│   ├── provision-agents.ts           # Idempotent agent provisioner
│   └── seed-kb.ts                    # Upload KB docs to Ringg
│
├── .github/
│   └── workflows/
│       ├── ci.yml
│       └── deploy.yml
│
└── docs/
    ├── architecture.md
    ├── runbook.md                    # How to deploy for a new hospital
    └── demo-script.md               # SE demo walkthrough
```

---

## 4. Ringg AI Integration

### 4.1 Agent Provisioning Script

All 6 agents are provisioned programmatically using the Ringg `POST /public/agent` endpoint. This runs once per customer deployment and is idempotent.

```typescript
// scripts/provision-agents.ts
const AGENTS = [
  {
    agent_name: "MediRoute Reception",
    agent_type: "inbound",
    intro_message: "Welcome to City General Hospital. I'm your virtual receptionist. How can I help you today?",
    introduction_and_objective: `You are the Reception AI for City General Hospital...`,
    task: `Identify patient intent and route to: Cardiology, Nephrology, General Physician, Hepatology, or Finance...`,
    response_guidelines: `Be warm, concise, and empathetic. Always confirm the patient's name before routing...`,
    primary_language: "en-IN",
    secondary_language: "hi-IN",
    custom_variables: ["session_id", "patient_name", "routing_history"]
  },
  // ... 5 department agents
]

for (const agent of AGENTS) {
  await ringgClient.post('/public/agent', agent)
}
```

### 4.2 Webhook-Driven State Machine

Ringg fires webhooks on call events. Our `/api/webhooks/ringg` handler drives the routing state machine:

```
call_started → reception_agent
     │
     ▼ (intent detected in transcript)
department_selected → update session_context in Redis
     │
     ▼
transfer_call → department_agent (via Ringg transfer)
     │
     ▼ (department_resolved webhook)
return_to_reception → wrap-up agent
     │
     ▼
call_ended → write session to PostgreSQL
```

### 4.3 Web Widget Integration

The Ringg embed widget is loaded in `RinggWebWidget.tsx`:

```typescript
loadAgent({
  agentId: process.env.NEXT_PUBLIC_RECEPTION_AGENT_ID,
  xApiKey: process.env.NEXT_PUBLIC_RINGG_API_KEY,
  defaultTab: "audio",
  title: "City General Hospital",
  description: "Speak to our AI receptionist 24/7",
  variables: {
    session_id: generateSessionId(),
  },
  widgetPosition: {
    triggerPlacement: "fixed",
    triggerAlignment: "bottom-right"
  }
})
```

### 4.4 Knowledge Base Per Department

Each department agent gets its own Ringg Knowledge Base:

| Agent | KB Content |
|---|---|
| Cardiology | Heart disease FAQs, ECG prep instructions, cardiology team bios |
| Nephrology | Dialysis schedule, kidney diet guide, lab value explanations |
| General Physician | Common ailments, OPD timings, prescription renewal process |
| Hepatology | Liver disease info, biopsy procedure, medication side-effects |
| Finance | Billing process, insurance panel list, payment plan options |

---

## 5. Dashboard — UI Pages

### 5.1 Live Call Monitor (`/`)
- **Real-time agent routing diagram** — animated SVG showing active call path through agents
- **Active sessions table** — patient name (anonymised), current agent, duration, routing history
- **Agent status cards** — Online / Busy / Idle per department
- **Live transcript feed** — scrolling call transcript for current active call

### 5.2 Agent Management (`/agents`)
- View all 6 Ringg agents with their config
- Edit prompts, voice, language inline
- One-click re-provision to Ringg API
- KB attachment status per agent

### 5.3 Session History (`/sessions`)
- Full session replay — complete routing timeline for past calls
- Export to CSV for compliance
- Filter by department, date, resolution status

### 5.4 Analytics (`/analytics`)
- Calls per department (bar chart)
- Average handle time per agent
- Routing accuracy (% correctly routed first time)
- Peak call hours heatmap
- Data from Ringg's `/analytics` endpoints

---

## 6. Kubernetes Architecture — The SE Differentiator

This is what sets this project apart. You're not just showing a demo — you're showing a hiring manager that you can deploy this for an enterprise customer on Day 1.

### 6.1 Why Kubernetes for Voice Agents

| Problem | K8s Solution | Cost Impact |
|---|---|---|
| Customer needs isolated deployment | Namespace per customer | No shared infrastructure risk |
| Idle agents waste money | KEDA scale-to-zero | Pods scale down when no calls |
| New hospital onboarding | Helm chart + values.yaml | 15-minute full deployment |
| API key rotation | Sealed Secrets + auto-restart | Zero-downtime secret rotation |
| Traffic spikes (morning OPD rush) | HPA + resource limits | Auto-scale, no manual ops |

### 6.2 Helm Chart — One Command Customer Deployment

```bash
helm install city-general ./helm/mediroute \
  --set hospital.name="City General Hospital" \
  --set ringg.apiKey="<customer-key>" \
  --set ringg.receptionAgentId="<agent-id>" \
  --set departments.cardiology.enabled=true \
  --set departments.finance.enabled=true \
  --namespace city-general \
  --create-namespace
```

Each customer gets:
- Isolated namespace
- Their own Redis instance (session isolation)
- Custom environment variables for their Ringg workspace
- Independent scaling policies

### 6.3 KEDA Scale-to-Zero

```yaml
# k8s/keda-scaledobject.yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: mediroute-web
spec:
  scaleTargetRef:
    name: mediroute-web
  minReplicaCount: 0      # ← Scale to zero when idle
  maxReplicaCount: 10
  triggers:
    - type: redis
      metadata:
        listName: active_calls
        listLength: "1"
```

When there are zero active calls, pods scale to zero. **Cost drops to near zero during off-hours.** This is the story you tell enterprise customers worried about AI infrastructure costs.

### 6.4 Cost Estimate Talking Points

| Scenario | Traditional | K8s + KEDA |
|---|---|---|
| 200-bed hospital, 8hr active window | Always-on VMs: ~$800/mo | Scale-to-zero pods: ~$120/mo |
| Multi-hospital (5 customers) | 5× VMs: ~$4000/mo | Shared cluster: ~$350/mo |
| Adding a 6th department agent | New VM provisioning: 2 days | Helm values change: 5 minutes |

---

## 7. Development Phases

### Phase 1 — Foundation (Week 1)
- [ ] Next.js project setup with Tailwind + shadcn/ui
- [ ] Ringg API client wrapper (`lib/ringg/client.ts`)
- [ ] Agent provisioning script — create all 6 agents via API
- [ ] Webhook receiver — parse Ringg events, store to Redis
- [ ] Basic dashboard shell — agent status cards

### Phase 2 — Core Agent Flow (Week 2)
- [ ] Routing state machine (`lib/ringg/handoff.ts`)
- [ ] Session context schema + Redis store
- [ ] Reception → Department → Reception loop (end-to-end test)
- [ ] Ringg web widget embedded on dashboard
- [ ] Live call monitor with real-time updates (SSE)

### Phase 3 — Department Depth (Week 3)
- [ ] System prompts for all 5 department agents
- [ ] Knowledge Base creation + upload via Ringg KB API
- [ ] FAQ content per department
- [ ] Sample conversations for each agent
- [ ] Session history page + transcript replay

### Phase 4 — K8s & Polish (Week 4)
- [ ] Dockerise the Next.js app
- [ ] K8s manifests — deployment, service, ingress
- [ ] Helm chart with customer-configurable values
- [ ] KEDA scale-to-zero configuration
- [ ] Analytics page wired to Ringg analytics API
- [ ] GitHub Actions CI/CD pipeline
- [ ] Demo script + runbook documentation

---

## 8. Demo Script (For the Interview)

**Opening (30 seconds):**
> "This is MediRoute — a multi-agent voice AI for hospitals built on Ringg AI. One number, six intelligent agents, zero hold music."

**Demo flow:**
1. Open the dashboard — show 6 agent cards, all Online
2. Click the voice widget — "I have chest pain and also a billing question"
3. Watch Reception agent answer → routing animation fires → Cardiology agent picks up
4. Cardiology resolves chest pain query → hands back to Reception
5. Reception picks up billing query → routes to Finance agent
6. Finance resolves → Reception wraps up call
7. Show the session timeline — full routing history visualised
8. Show Analytics — "This is what a hospital ops team sees every morning"

**Kubernetes pitch (60 seconds):**
> "Now here's what matters for enterprise deployment. Every hospital customer gets their own isolated namespace. When the hospital is asleep, KEDA scales the pods to zero — they pay for compute only when calls are active. A new hospital goes live in 15 minutes with one Helm command. That's how we deploy voice agents cheaper and more systematically than any other approach."

---

## 9. Environment Variables

```bash
# .env.local
RINGG_API_KEY=                          # Ringg workspace API key
RINGG_BASE_URL=https://prod-api.ringg.ai/ca/api/v0
NEXT_PUBLIC_RECEPTION_AGENT_ID=         # After provisioning
NEXT_PUBLIC_RINGG_API_KEY=              # Public key for web widget

# Department agent IDs (populated by provision script)
CARDIOLOGY_AGENT_ID=
NEPHROLOGY_AGENT_ID=
GP_AGENT_ID=
HEPATOLOGY_AGENT_ID=
FINANCE_AGENT_ID=

# Infrastructure
REDIS_URL=                              # Upstash Redis URL
DATABASE_URL=                           # Neon PostgreSQL
WEBHOOK_SECRET=                         # HMAC for webhook verification
```

---

## 10. Why This Project Wins the Role

| What the JD asks for | What this project proves |
|---|---|
| "Run killer demos" | Live voice widget with animated routing diagram |
| "Map real business workflows into AI agent flows" | Healthcare triage → department → resolution → wrap-up |
| "Understand technical products deeply" | Ringg API used end-to-end: agents, KB, webhooks, widget |
| "Get hands-on with APIs and prompts" | 6 distinct agents, each with tuned system prompts |
| "Help customers deploy agents faster" | Helm chart = 15-min onboarding for any new hospital |
| "Show both speed and depth" | Working system + K8s infra in 4 weeks |
| "Create reusable demo environments" | Helm chart is reusable for any healthcare customer |
| "Support enterprise conversations" | Kubernetes cost story + multi-tenancy architecture |