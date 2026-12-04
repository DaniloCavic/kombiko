"use client";

import dynamic from "next/dynamic";

export const CompaniesMapLazy = dynamic(() => import("./companies-map"), {
  ssr: false,
  loading: () => <div className="bg-muted h-[70vh] min-h-96 animate-pulse rounded-xl" />,
});
