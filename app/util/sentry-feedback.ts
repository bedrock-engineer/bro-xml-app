import * as Sentry from "@sentry/react-router/cloudflare";

type Feedback = NonNullable<ReturnType<typeof Sentry.getFeedback>>;

/**
 * Sentry's feedback form (~40 KB), loaded only when an error page offers it,
 * rather than with every page. Production only, like Sentry itself.
 * Equivalent to Sentry's feedbackIntegration, built from @sentry/feedback
 * directly so the bundler can split it into its own chunk.
 */
export async function loadFeedback(): Promise<Feedback | null> {
  if (!import.meta.env.PROD) {
    return null;
  }
  const existing = Sentry.getFeedback();
  if (existing) {
    return existing;
  }
  const {
    buildFeedbackIntegration,
    feedbackModalIntegration,
    feedbackScreenshotIntegration,
  } = await import("@sentry/feedback");
  const feedbackIntegration = buildFeedbackIntegration({
    getModalIntegration: () => feedbackModalIntegration,
    getScreenshotIntegration: () => feedbackScreenshotIntegration,
  });
  // No floating widget button; the form opens from the error page's button
  const integration = feedbackIntegration({
    autoInject: false,
    colorScheme: "system",
  });
  Sentry.addIntegration(integration);
  return integration;
}
