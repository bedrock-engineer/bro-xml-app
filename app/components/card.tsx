import type { PropsWithChildren } from "react";

export const Card = (props: PropsWithChildren) => (
  <div
    className="bg-gray-1 border border-gray-5 rounded-sm p-(--card-padding)"
    {...props}
  />
);

export const CardTitle = (props: PropsWithChildren) => (
  <h3 className="heading-4 mbe-4" {...props} />
);
