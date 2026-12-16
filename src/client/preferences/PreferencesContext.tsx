import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { UnitDisplayMode } from "framing-engine";

const STORAGE_KEY = "wall-builder:preferences";

export type Theme = "light" | "dark";

interface StoredPreferences {
  theme: Theme;
  unitDisplay: UnitDisplayMode;
  showAllMeasurements: boolean;
  showJointMarkers: boolean;
}

const DEFAULTS: StoredPreferences = {
  theme: "light",
  unitDisplay: "inches",
  showAllMeasurements: false,
  showJointMarkers: false,
};

function loadStored(): StoredPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULTS, theme: window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light" };
    }
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

interface PreferencesState extends StoredPreferences {
  setTheme: (theme: Theme) => void;
  setUnitDisplay: (mode: UnitDisplayMode) => void;
  setShowAllMeasurements: (show: boolean) => void;
  setShowJointMarkers: (show: boolean) => void;
}

const PreferencesContext = createContext<PreferencesState | null>(null);

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<StoredPreferences>(loadStored);

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  const setTheme = useCallback((theme: Theme) => setPrefs((p) => ({ ...p, theme })), []);
  const setUnitDisplay = useCallback((unitDisplay: UnitDisplayMode) => setPrefs((p) => ({ ...p, unitDisplay })), []);
  const setShowAllMeasurements = useCallback((showAllMeasurements: boolean) => setPrefs((p) => ({ ...p, showAllMeasurements })), []);
  const setShowJointMarkers = useCallback((showJointMarkers: boolean) => setPrefs((p) => ({ ...p, showJointMarkers })), []);

  return (
    <PreferencesContext.Provider value={{ ...prefs, setTheme, setUnitDisplay, setShowAllMeasurements, setShowJointMarkers }}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesState {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used within a PreferencesProvider");
  return ctx;
}
