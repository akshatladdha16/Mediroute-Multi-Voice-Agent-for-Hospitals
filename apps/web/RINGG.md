---
name: Ringg
description: Use when building AI voice agents for outbound campaigns, inbound call handling, or web-based voice interactions. Reach for this skill when agents need to create assistants, launch bulk calling campaigns, configure webhooks, manage call history, or integrate voice AI into applications.
metadata:
    mintlify-proj: ringg
    version: "1.0"
---

# Ringg AI Skill

## Product Summary

Ringg AI is an AI voice agent platform that automates phone-based interactions at scale. It handles 10,000+ concurrent calls with 99.9% script adherence across 20+ languages. Agents use Ringg to create AI voice assistants, launch bulk outbound campaigns, handle inbound calls, and embed voice interactions on websites.

**Key files and endpoints:**
- API base: `https://prod-api.ringg.ai/ca/api/v0`
- Authentication: `X-API-KEY` header (obtain from dashboard → API)
- Core resources: Assistants (agents), Campaigns (bulk calls), Knowledge Bases (reference docs), Numbers (phone IDs), History (call logs), Analytics (metrics)
- Dashboard sections: Assistants, Campaigns, Knowledge Base, Numbers, History, Analytics, Workspace Settings

**Primary docs:** https://docs.ringg.ai

---

## When to Use

Reach for this skill when:

- **Creating voice agents**: Building AI assistants for outbound campaigns, inbound support, or web-based calls
- **Launching campaigns**: Setting up bulk calling operations with contact lists and scheduling
- **Making individual calls**: Initiating single calls via API with custom variables for personalization
- **Configuring webhooks**: Setting up real-time event notifications (call_started, call_completed, recording_completed, analysis_completed)
- **Reviewing call data**: Accessing transcripts, recordings, analytics, and call history
- **Integrating with external systems**: Connecting Ringg to CRMs, Zapier, or custom applications via API
- **Troubleshooting call failures**: Diagnosing connectivity, voicemail, or prompt issues
- **Optimizing performance**: Tuning voice selection, prompt clarity, call timing, and concurrency settings

---

## Quick Reference

### Essential API Headers
```
X-API-KEY: your-api-key-here
Content-Type: application/json
```

### Core Endpoints
| Task | Endpoint | Method |
|------|----------|--------|
| Get workspace info | `/workspace` | GET |
| List assistants | `/agent/all` | GET |
| Create assistant | `/agent/v1` | POST |
| Edit assistant | `/agent/v1` | PATCH |
| Get phone numbers | `/workspace/numbers` | GET |
| Make individual call | `/calling/outbound/individual` | POST |
| Get call history | `/calling/history` | GET |
| Get analytics | `/analytics/platform-analytics` | GET |
| Upload campaign contacts | `/campaign/upload-contact-list` | POST |
| Start campaign | `/campaign/start` | POST |
| Subscribe to webhooks | `/agent/v1` (operation: edit_event_subscriptions) | PATCH |

### Assistant Configuration Fields
| Field | Required | Notes |
|-------|----------|-------|
| Agent Name | Yes | Include use case + language (e.g., "Loan Collection – Hindi") |
| Primary Language | Yes | e.g., English (IN), Hindi, Spanish |
| Secondary Language | No | Fallback language for code-switching |
| Voice Character | Yes | Tanya, Naina, Raj, Rahul, Anya, etc. |
| Prompt (First Message) | Yes | Opening line; supports `@{{variable}}` syntax |
| Prompt (Objective) | Yes | Role, context, and goals |
| Prompt (Response Guidelines) | Yes | Tone, persona, length rules |
| Custom Variables | No | Dynamic placeholders: `{{callee_name}}`, `{{mrp}}`, etc. |
| Knowledge Base | No | Attach for live document lookups |
| Call Duration | No | Max call length in seconds |
| Voicemail Detection | No | Auto-detect and handle voicemail |
| Noise Filtering | No | Reduce background noise |

### Campaign CSV Format
```csv
phone_number,callee_name,mrp,loan_amount
+919994008915,Sarath,50000,120000
+919731553396,Vikram,35000,75000
```

### Webhook Event Types
| Event | Trigger | Use For |
|-------|---------|---------|
| `call_started` | Call initiated | Real-time monitoring |
| `call_completed` | Call attempt finishes | Logging outcomes, transcripts |
| `recording_completed` | Audio processed | Accessing recordings |
| `platform_analysis_completed` | AI analysis done | Key points, summaries |
| `client_analysis_completed` | Custom analysis done | Structured data extraction |
| `all_processing_completed` | All post-call work done | Full call package ready |

### Call Status Values
- `registered` – Queued, waiting to process
- `ongoing` – Currently in progress
- `retry` – Scheduled for next attempt
- `completed` – Call finished, discussion happened
- `failed` – All retries exhausted
- `error` – Unknown error (terminal state)
- `cancelled` – Manually stopped

---

## Decision Guidance

### When to Use Single Prompt vs. Multi Prompt

| Scenario | Single Prompt | Multi Prompt |
|----------|---------------|-------------|
| Simple reminders, surveys | ✓ | |
| Linear workflows | ✓ | |
| Branching conversations | | ✓ |
| Conditional paths (e.g., loan collections) | | ✓ |
| Complex decision trees | | ✓ |

### When to Use Deterministic vs. Non-Deterministic Knowledge Base

| Scenario | Deterministic KB | Non-Deterministic KB |
|----------|------------------|----------------------|
| Structured data (product catalog, pricing) | ✓ | |
| Explicit field mapping needed | ✓ | |
| FAQs, unstructured documents | | ✓ |
| Flexibility over precision | | ✓ |
| High accuracy required | ✓ | |

### When to Use Dashboard vs. API

| Task | Dashboard | API |
|------|-----------|-----|
| Create/configure assistants | ✓ | ✓ |
| Launch campaigns | ✓ | ✓ |
| Make individual calls | | ✓ |
| Review call history | ✓ | ✓ |
| Set up webhooks | | ✓ |
| Bulk contact management | ✓ | ✓ |
| Real-time integrations | | ✓ |

---

## Workflow

### Creating and Launching an Assistant

1. **Navigate to Assistants** → Click **+ Create Assistant**
2. **Choose call type**: Outbound, Inbound, or Webcall
3. **Select template or start blank**: Pick industry template or Blank + orchestration type (Single/Multi Prompt)
4. **Fill agent basics**: Name, primary language, secondary language (optional)
5. **Choose voice**: Select character (Tanya, Naina, Raj, etc.) from Most Used or Neutral tabs
6. **Click Next** → Proceed to configuration page
7. **Write prompt**: First message, objective, response guidelines
8. **Add custom variables** (if needed): `{{callee_name}}`, `{{mrp}}`, etc.
9. **Attach Knowledge Base** (if needed): Select from existing KBs or create new
10. **Configure call settings**: Duration, voicemail detection, noise filtering, timezone, retry logic
11. **Test call**: Click **Test call** button to verify before deploying
12. **Save and deploy**: Assistant is ready for campaigns or API calls

### Making Your First API Call

1. **Get API key**: Dashboard → API → Copy X-API-KEY
2. **Retrieve assistants**: `GET /agent/all` to find agent_id
3. **Retrieve numbers**: `GET /workspace/numbers` to find from_number_id
4. **Initiate call**: `POST /calling/outbound/individual` with name, mobile_number, agent_id, from_number_id, custom_args_values
5. **Check response**: Confirm `Call Status: success` and capture Unique Call ID
6. **Monitor status**: Poll `/calling/history` or subscribe to webhooks for updates

### Launching a Bulk Campaign

1. **Prepare CSV**: Phone numbers + custom variables (callee_name, mrp, etc.)
2. **Navigate to Campaigns** → Click **+ Create Campaign**
3. **Fill campaign settings**: Name, assistant, numbers, start/end date/time, timezone
4. **Click Next** → Upload CSV file
5. **Map columns**: Confirm phone_number column and custom variable columns
6. **Review and save**: Click **Make Call** to activate
7. **Monitor**: View campaign status (Scheduled/Ongoing), check History and Analytics
8. **Manage concurrency** (if needed): Campaigns page → **Manage Concurrency** → allocate slots per campaign

### Setting Up Webhooks

1. **Get agent_id**: From Assistants list or API `/agent/all`
2. **Prepare webhook URL**: HTTPS endpoint that returns HTTP 200 within 30 seconds
3. **Choose events**: Select from call_started, call_completed, recording_completed, platform_analysis_completed, client_analysis_completed, all_processing_completed
4. **PATCH /agent/v1**: Send operation: "edit_event_subscriptions" with agent_id, event_type array, callback_url, headers, method_type
5. **Test delivery**: Trigger a test call and verify webhook receives payload
6. **Implement retry handling**: Expect up to 3 retries (10s, 1min, 2min intervals) if endpoint fails

### Reviewing Call History and Analytics

1. **Navigate to History**: Filter by date range, assistant, call status, direction
2. **Click a call row**: Opens Call Analysis panel with transcript, recording, duration, latency
3. **Export data**: Click **Export** to download filtered calls as CSV
4. **Navigate to Analytics**: View summary metrics (Total Calls, Connectivity %, Avg Duration, Cost)
5. **Analyze trends**: Check "Calls by Day" chart and "Call Status Distribution" donut
6. **Drill down**: Filter by assistant or number to identify performance gaps

---

## Common Gotchas

- **Phone number format**: Always include country code (e.g., +91 for India, +1 for US). Calls fail silently without it.
- **Custom variables not appearing**: Use `@{{variable_name}}` syntax in prompts, not `{{variable_name}}`. CSV column names must match exactly.
- **Webhook subscriptions overwriting**: Subscribing to the same event_type twice for the same agent overwrites the first URL. Use a single webhook URL with internal routing instead.
- **API key regeneration breaks integrations**: Regenerating your API key immediately invalidates the old one. Update all applications before regenerating.
- **Campaign CSV missing columns**: If custom variables are referenced in the prompt but missing from CSV, calls fail. Verify all referenced variables exist in the CSV.
- **Voicemail detection delays**: Voicemail detection adds latency. Disable if not needed to improve response time.
- **Concurrent call limits**: Default concurrency is split equally across all running campaigns. Use **Manage Concurrency** to allocate slots explicitly.
- **Knowledge Base file limits**: Max 4 files per KB, 512 MB each. Larger documents must be split.
- **Webhook timeout**: Endpoint must respond within 30 seconds. Long-running operations should queue asynchronously and return 200 immediately.
- **Call status "registered" vs. "ongoing"**: "Registered" means queued; "ongoing" means actively dialing. Don't assume call is connected until "completed" or "failed".
- **Duplicate webhook events**: Use `call_id` for idempotency. Webhooks may retry and send the same event multiple times.
- **Prompt too long**: Overly complex prompts increase latency and reduce script adherence. Keep objectives concise and use Multi Prompt for branching.

---

## Verification Checklist

Before submitting work with Ringg AI:

- [ ] **API key is valid**: Test with `GET /workspace` endpoint
- [ ] **Assistant is configured**: Prompt, voice, and call settings are complete
- [ ] **Test call succeeds**: Run **Test call** from assistant page and verify conversation flow
- [ ] **Custom variables match CSV**: All `@{{variable}}` references in prompt exist in campaign CSV
- [ ] **Phone numbers are provisioned**: Verify from_number_id exists in `/workspace/numbers`
- [ ] **Campaign CSV is valid**: Phone numbers include country code, no missing columns
- [ ] **Webhook endpoint is HTTPS**: HTTP endpoints will fail; must be HTTPS
- [ ] **Webhook returns 200**: Test endpoint responds with HTTP 200 within 30 seconds
- [ ] **Knowledge Base is trained**: If attached, verify KB is in "trained" state before launching
- [ ] **Call history shows expected data**: Check History page for recent calls; verify transcripts and recordings are present
- [ ] **Analytics reflect campaign**: Check Analytics page; confirm call counts and connectivity % match expectations
- [ ] **No duplicate webhook subscriptions**: Verify only one callback_url per event_type per agent

---

## Resources

**Comprehensive page listing:** https://docs.ringg.ai/llms.txt

**Critical documentation pages:**
- [API Quick Start Guide](https://docs.ringg.ai/api-reference/quick-start/guide) – Make your first call in 5 minutes
- [Create an Assistant](https://docs.ringg.ai/get-started/guides/create-assistant) – Step-by-step assistant setup
- [Webhooks Initial Setup](https://docs.ringg.ai/webhooks/initial-setup) – Configure real-time event subscriptions

---

> For additional documentation and navigation, see: https://docs.ringg.ai/llms.txt