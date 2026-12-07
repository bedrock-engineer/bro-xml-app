import { PostHog } from "posthog-node";
import { createContext } from "react-router";
import type { Route } from "../+types/root";

/** Server-side PostHog client; null when PostHog is not configured */
export const posthogContext = createContext<PostHog | null>(null);

export const posthogMiddleware: Route.MiddlewareFunction = async (
  { request, context },
  next,
) => {
  const token = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
  const host = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;

  if (!token || !host) {
    if (import.meta.env.DEV) {
      const missingVariable = token
        ? "VITE_PUBLIC_POSTHOG_HOST"
        : "VITE_PUBLIC_POSTHOG_PROJECT_TOKEN";
      throw new Error(
        `${missingVariable} variable required by PostHog is missing or un-configured, this causes events to be silently missed. This error stops appearing once ${missingVariable} is configured`,
      );
    }
    return next();
  }

  const posthog = new PostHog(token, {
    host,
    flushAt: 1,
    flushInterval: 0,
    enableExceptionAutocapture: true,
  });
  const sessionId = request.headers.get("X-POSTHOG-SESSION-ID");
  const distinctId = request.headers.get("X-POSTHOG-DISTINCT-ID");

  context.set(posthogContext, posthog);

  return posthog.withContext(
    {
      sessionId: sessionId ?? undefined,
      distinctId: distinctId ?? undefined,
    },
    async () => {
      try {
        return await next();
      } catch (error) {
        posthog.captureException(error);
        throw error;
      } finally {
        await posthog.shutdown().catch(() => {
          // Ignore shutdown/flush errors; they must not mask the response.
        });
      }
    },
  );
};
