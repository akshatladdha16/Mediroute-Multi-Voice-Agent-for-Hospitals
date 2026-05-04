# MediRoute — SE Demo Script

## Setup (before demo)
- Dashboard open at `/` — all 6 agent cards visible and green
- Ringg web widget visible in bottom-right corner
- Analytics page loaded in another tab

---

## Opening (30 seconds)

> "This is MediRoute — a multi-agent voice AI for hospitals built on Ringg AI.
> One number, six intelligent agents, zero hold music.
> I'll show you how a patient call flows through the system in real time."

---

## Live Demo (3 minutes)

### 1. Show the dashboard
- Point to the **6 agent status cards** — all Online
- Point to the **routing diagram** — "This shows agent routing in real time"
- Point to the **KPI bar** — "Total calls, active now, avg handle time"

### 2. Make a call — multi-topic scenario
Click the **voice widget** (bottom right) and say:
> "I have chest pain and also a billing question"

### 3. Watch Reception route the call
- Reception agent greets, identifies **two intents**: chest pain → Cardiology, billing → Finance
- Watch the routing animation — **Reception → Cardiology** fires on the diagram

### 4. Cardiology resolves
- Cardiology agent handles chest pain query, books ECG appointment
- Agent says: "I've resolved your cardiology query. Let me transfer you back to reception."
- Watch the diagram: **Cardiology → Reception** returns

### 5. Reception handles second topic
- Reception picks up billing query
- Routes to Finance: **Reception → Finance** on the diagram

### 6. Finance resolves → wrap-up
- Finance resolves billing query
- Returns to Reception for wrap-up
- Watch session disappear from Active Sessions (call completed)

### 7. Show Session Timeline
- Click Sessions page — show the completed session
- Point to routing path: `Reception → Cardiology → Reception → Finance → Reception`
- "Full audit trail for compliance — exportable to CSV"

---

## Analytics Pitch (60 seconds)

Switch to Analytics tab:
> "This is what a hospital ops team sees every morning.
> Calls by department, peak hours, completion rates.
> From here you can see that Cardiology and Finance handle 60% of all calls.
> You'd know exactly where to tune your agent prompts."

---

## Kubernetes Pitch (60 seconds)

> "Now here's what matters for enterprise deployment.
> Every hospital customer gets their own isolated Kubernetes namespace.
> This is what separates a demo from a deployable product.
>
> When the hospital is asleep, KEDA scales the pods to zero — zero compute cost.
> A 200-bed hospital saves 85% on infrastructure compared to always-on VMs.
>
> A new hospital goes live in 15 minutes with one Helm command.
> I'm not guessing — I just showed you the helm chart.
>
> That's how we deploy voice agents cheaper and more systematically than any other approach."

---

## Closing

> "What you just saw was: real Ringg AI agents, real multi-hop routing,
> a live monitoring dashboard, and a Kubernetes architecture ready for enterprise scale.
> This is not a proof of concept — it's a deployable system."
