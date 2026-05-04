# MediRoute — Runbook: Deploy for a New Hospital

## Prerequisites
- Node.js 20+, Docker, kubectl, Helm 3, Supabase account, Ringg AI workspace
- Kubernetes cluster with KEDA and nginx-ingress installed

---

## Step 1 — Supabase Setup

1. Create a new Supabase project at https://supabase.com
2. Copy your **Project URL**, **anon key**, and **service role key** from Settings → API
3. Copy your **connection strings** from Settings → Database → Connection Pooling (Transaction mode for `DATABASE_URL`) and Direct connection for `DIRECT_URL`

---

## Step 2 — Configure Environment

```bash
cp apps/web/.env.local.example apps/web/.env.local
# Fill in DATABASE_URL, DIRECT_URL, NEXT_PUBLIC_SUPABASE_URL, etc.
```

---

## Step 3 — Run Database Migrations

```bash
cd apps/web
npx prisma migrate deploy
```

---

## Step 4 — Provision Ringg Agents

```bash
npx tsx scripts/provision-agents.ts
# Copy the printed agent IDs into .env.local
```

---

## Step 5 — Seed Knowledge Bases

```bash
npx tsx scripts/seed-kb.ts
```

---

## Step 6 — Local Development

```bash
cd apps/web
npm run dev
# Open http://localhost:3000
```

---

## Step 7 — Production Deployment via Helm

```bash
helm install <hospital-slug> ./helm/mediroute \
  --set hospital.name="<Hospital Name>" \
  --set hospital.domain="<hostname>" \
  --set supabase.databaseUrl="<DATABASE_URL>" \
  --set supabase.directUrl="<DIRECT_URL>" \
  --set supabase.url="<SUPABASE_URL>" \
  --set supabase.anonKey="<ANON_KEY>" \
  --set ringg.apiKey="<RINGG_API_KEY>" \
  --set ringg.publicApiKey="<RINGG_PUBLIC_API_KEY>" \
  --set ringg.receptionAgentId="<RECEPTION_AGENT_ID>" \
  --namespace <hospital-slug> \
  --create-namespace
```

---

## Ringg Webhook Configuration

After deployment, register the webhook URL in your Ringg workspace:
- URL: `https://<your-domain>/api/webhooks/ringg`
- Events: `call_started`, `call_ended`, `transfer_initiated`, `transfer_completed`, `department_resolved`
- HMAC Secret: set `WEBHOOK_SECRET` in your environment

---

## Scaling

- **Scale out**: `kubectl scale deployment mediroute-web --replicas=5 -n <namespace>`
- **KEDA auto-scale**: Automatically scales to 0 when no active calls
- **HPA**: Scales based on CPU/memory for traffic spikes

---

## Monitoring

```bash
# Pod status
kubectl get pods -n <namespace>

# Logs
kubectl logs -l app=mediroute-web -n <namespace> --tail=100 -f

# HPA status
kubectl get hpa -n <namespace>
```
