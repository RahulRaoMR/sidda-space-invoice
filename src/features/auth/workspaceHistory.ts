const key = "sidda-space-entry";

export function readWorkspaceHistory() {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function rememberWorkspaceVisit(value: "welcome" | "account") {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Entry still works when storage is unavailable.
  }
}
