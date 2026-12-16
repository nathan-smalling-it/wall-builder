import { usePreferences } from "../preferences/PreferencesContext.js";

export function UnitToggle() {
  const { unitDisplay, setUnitDisplay } = usePreferences();
  return (
    <button type="button" className="toggle-button" onClick={() => setUnitDisplay(unitDisplay === "inches" ? "feet-inches" : "inches")}>
      Units: {unitDisplay === "inches" ? "Inches" : "Feet-inches"}
    </button>
  );
}
