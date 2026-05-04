-- CreateEnum
CREATE TYPE "agent_type" AS ENUM ('INBOUND', 'OUTBOUND_INBOUND');

-- CreateEnum
CREATE TYPE "department" AS ENUM ('RECEPTION', 'CARDIOLOGY', 'NEPHROLOGY', 'GENERAL_PHYSICIAN', 'HEPATOLOGY', 'FINANCE');

-- CreateEnum
CREATE TYPE "agent_status" AS ENUM ('ONLINE', 'BUSY', 'IDLE', 'OFFLINE');

-- CreateEnum
CREATE TYPE "session_status" AS ENUM ('ACTIVE', 'COMPLETED', 'ABANDONED');

-- CreateEnum
CREATE TYPE "call_event_type" AS ENUM ('CALL_STARTED', 'CALL_ENDED', 'AGENT_ASSIGNED', 'INTENT_DETECTED', 'TRANSFER_INITIATED', 'TRANSFER_COMPLETED', 'DEPARTMENT_RESOLVED', 'KB_QUERIED');

-- CreateTable
CREATE TABLE "agents" (
    "id" TEXT NOT NULL,
    "ringg_id" TEXT,
    "name" TEXT NOT NULL,
    "type" "agent_type" NOT NULL,
    "department" "department" NOT NULL,
    "status" "agent_status" NOT NULL DEFAULT 'IDLE',
    "voice" TEXT NOT NULL DEFAULT 'en-US-Neural2-F',
    "language" TEXT NOT NULL DEFAULT 'en-IN',
    "prompt" TEXT,
    "intro_message" TEXT,
    "kb_attached" BOOLEAN NOT NULL DEFAULT false,
    "kb_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agents_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "patient_name" TEXT,
    "mobile_number" TEXT,
    "visit_reason" TEXT,
    "language" TEXT NOT NULL DEFAULT 'en-IN',
    "status" "session_status" NOT NULL DEFAULT 'ACTIVE',
    "current_agent_id" TEXT,
    "routing_history" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "resolved_topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "pending_topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMP(3),
    "duration_seconds" INTEGER,
    "transcript" JSONB,
    "metadata" JSONB,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "call_events" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "event_type" "call_event_type" NOT NULL,
    "agent_id" TEXT,
    "department" "department",
    "payload" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "call_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "handoffs" (
    "id" TEXT NOT NULL,
    "session_id" TEXT NOT NULL,
    "from_department" "department" NOT NULL,
    "to_department" "department" NOT NULL,
    "reason" TEXT,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "handoffs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "department" "department" NOT NULL,
    "total_calls" INTEGER NOT NULL DEFAULT 0,
    "avg_handle_time" DOUBLE PRECISION,
    "routing_accuracy" DOUBLE PRECISION,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "analytics_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "agents_ringg_id_key" ON "agents"("ringg_id");

-- CreateIndex
CREATE UNIQUE INDEX "sessions_session_id_key" ON "sessions"("session_id");

-- CreateIndex
CREATE INDEX "call_events_session_id_idx" ON "call_events"("session_id");

-- CreateIndex
CREATE INDEX "handoffs_session_id_idx" ON "handoffs"("session_id");

-- CreateIndex
CREATE UNIQUE INDEX "analytics_date_department_key" ON "analytics"("date", "department");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_current_agent_id_fkey" FOREIGN KEY ("current_agent_id") REFERENCES "agents"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "call_events" ADD CONSTRAINT "call_events_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "handoffs" ADD CONSTRAINT "handoffs_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
