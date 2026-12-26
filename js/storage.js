const PREFIX = "atmos-weather:";
export function readJSON(key, fallback) {
  try {
    const value = localStorage.getItem(PREFIX + key);
    return value ? JSON.parse(value) : fallback;
  } catch { return fallback; }
}
export function writeJSON(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)); }
  catch (error) { console.warn("Could not save preference:", error); }
}
export function getPreferences() {
  return readJSON("preferences", { unit: "celsius", theme: "dark", favourites: [] });
}
export function savePreferences(value) { writeJSON("preferences", value); }
export function getCached(key, maxAge = 15 * 60 * 1000) {
  const item = readJSON("cache:" + key, null);
  if (!item || Date.now() - item.savedAt > maxAge) return null;
  return item.data;
}
export function saveCached(key, data) { writeJSON("cache:" + key, { data, savedAt: Date.now() }); }
