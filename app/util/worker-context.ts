import { createContext } from "react-router";

/**
 * Cloudflare Worker bindings and execution context, set on the router context
 * by workers/app.ts. App code typechecks against DOM types
 * (worker-configuration.d.ts is only included for workers/), so the parts of
 * the Workers API the app uses are typed here.
 */
export interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
}

interface FeedbackStore {
  put(key: string, value: string): Promise<void>;
}

export interface WorkerContext {
  env: { FEEDBACK_KV?: FeedbackStore };
  ctx: WorkerExecutionContext;
}

/** null outside the Worker (e.g. the React Router dev server without it) */
export const workerContext = createContext<WorkerContext | null>(null);
