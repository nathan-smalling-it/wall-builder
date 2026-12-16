import { usePreferences } from "../preferences/PreferencesContext.js";

export function JointMarkersToggle() {
  const { showJointMarkers, setShowJointMarkers } = usePreferences();
  return (
    <button type="button" className="toggle-button" onClick={() => setShowJointMarkers(!showJointMarkers)}>
      Joint markers: {showJointMarkers ? "On" : "Off"}
    </button>
  );
}
