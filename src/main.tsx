import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./app/App";
import { AppErrorBoundary } from "./app/AppErrorBoundary";
import { initializeCrashReporting } from "./game/crashReporting";
import { migrateLegacyStorageKeys, STORAGE_KEYS } from "./shared/storageKeys";
import "./appStyles";

migrateLegacyStorageKeys(localStorage);
initializeCrashReporting();

if (localStorage.getItem(STORAGE_KEYS.theme) !== "light") {
  document.documentElement.dataset.theme = "dark";
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);
