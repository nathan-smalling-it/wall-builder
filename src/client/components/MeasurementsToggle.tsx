import { usePreferences } from "../preferences/PreferencesContext.js";

export function MeasurementsToggle() {
  const { showAllMeasurements, setShowAllMeasurements } = usePreferences();
  return (
    <button type="button" className="toggle-button" onClick={() => setShowAllMeasurements(!showAllMeasurements)}>
      Stud measurements: {showAllMeasurements ? "On" : "Off"}
    </button>
  );
}
