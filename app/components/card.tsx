import type { PropsWithChildren } from "react";

export const Card = (props: PropsWithChildren) => (
  <div className="bg-white border border-gray-6 rounded-sm p-6" {...props} />
);

export const CardTitle = (props: PropsWithChildren) => (
  <h3 className="heading-4 mb-4" {...props} />
);
