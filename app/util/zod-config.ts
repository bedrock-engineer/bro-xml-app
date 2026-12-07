import { z } from "zod";

// Zod probes eval support with `new Function("")` the first time an object
// schema is constructed. Our CSP has no 'unsafe-eval', so the probe is
// harmless but reports a violation to Sentry on every page load. Jitless mode
// skips the probe.
//
// This must run before gef-parser builds its schemas at module-evaluation
// time, so parseGEF imports this module before it imports gef-parser.
z.config({ jitless: true });
