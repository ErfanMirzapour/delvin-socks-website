"use client";

import { createContext, useContext } from "react";
import type { SiteContent } from "@/lib/site-content";

const ContentContext = createContext<SiteContent | null>(null);

export function SiteContentProvider({ content, children }: { content: SiteContent; children: React.ReactNode }) {
  return <ContentContext.Provider value={content}>{children}</ContentContext.Provider>;
}

export function useSiteContent() {
  const content = useContext(ContentContext);
  if (!content) throw new Error("Site content provider is missing");
  return content;
}
