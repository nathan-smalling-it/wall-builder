import { usePreferences } from "../preferences/PreferencesContext.js";

export function ThemeToggle() {
  const { theme, setTheme } = usePreferences();
  return (
    <button type="button" className="toggle-button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>
      {theme === "dark" ? "☀ Light mode" : "🌙 Dark mode"}
    </button>
  );
}
