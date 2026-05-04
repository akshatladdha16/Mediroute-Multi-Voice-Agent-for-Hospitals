// Simple in-process event emitter for Server-Sent Events
// In production with multiple pods, replace this with Supabase Realtime or Redis pub/sub

import { EventEmitter } from "events";

class SSEEmitter extends EventEmitter {}

// Singleton — shared across requests in the same Node.js process
export const sseEmitter = new SSEEmitter();
sseEmitter.setMaxListeners(100); // support up to 100 concurrent SSE clients
