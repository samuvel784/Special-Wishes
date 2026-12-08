import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

/**
 * Apply the saved theme before React mounts so the first paint matches it.
 *
 * next-themes takes over after mount; this only prevents a light flash for visitors who picked
 * dark mode (or whose OS prefers it). It is a bundled module, not an inline <script>, so the CSP
 * does not need another hash.
 */
function applyInitialTheme() {
  const STORAGE_KEY = "sw-theme";
  const root = document.documentElement;
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false;
    const dark = stored === "dark" || (stored !== "light" && prefersDark);
    root.classList.toggle("dark", dark);
    root.style.colorScheme = dark ? "dark" : "light";
  } catch {
    /* private mode / storage disabled: next-themes will still use system preference */
  }
}

applyInitialTheme();

createRoot(document.getElementById("root")!).render(<App />);
