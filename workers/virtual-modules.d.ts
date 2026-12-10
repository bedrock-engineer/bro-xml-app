// Declared here so the Worker typechecks on its own: the generated route
// types would pull the whole app (typed against the DOM) into this project.
declare module "virtual:react-router/server-build" {
  import type { ServerBuild } from "react-router";
  const build: ServerBuild;
  export = build;
}
