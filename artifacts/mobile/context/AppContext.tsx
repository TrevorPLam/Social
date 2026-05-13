import React, { createContext, useContext, useState } from "react";

export type MediaType = "all" | "photo" | "video" | "text";
export type AudienceFilter = "forYou" | "friends";

export const CURRENT_USER_ID = 1;

interface AppContextType {
  mediaFilter: MediaType;
  audienceFilter: AudienceFilter;
  setMediaFilter: (f: MediaType) => void;
  setAudienceFilter: (f: AudienceFilter) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [mediaFilter, setMediaFilter] = useState<MediaType>("all");
  const [audienceFilter, setAudienceFilter] = useState<AudienceFilter>("forYou");

  return (
    <AppContext.Provider
      value={{ mediaFilter, audienceFilter, setMediaFilter, setAudienceFilter }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within AppProvider");
  return ctx;
}
