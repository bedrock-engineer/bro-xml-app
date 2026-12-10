import * as Sentry from "@sentry/cloudflare";
import { createRequestHandler, RouterContextProvider } from "react-router";
import { workerContext } from "../app/util/worker-context";

const requestHandler = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);

export default Sentry.withSentry(
  () => ({
    dsn: import.meta.env.VITE_SENTRY_DSN,
    enabled: import.meta.env.PROD,
  }),
  {
    async fetch(request, _env, ctx) {
      const context = new RouterContextProvider();
      context.set(workerContext, { ctx });
      return requestHandler(request, context);
    },
  } satisfies ExportedHandler<Env>,
);
