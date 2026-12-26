import { getPreferences, savePreferences, getCached, saveCached } from "./storage.js";
import { weatherInfo, formatTime, formatDay, renderHourly, renderDaily, drawTemperatureChart } from "./ui.js";

const $ = id => document.getElementById(id);
const GEO = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST = "https://api.open-meteo.com/v1/forecast";
const AIR = "https://air-quality-api.open-meteo.com/v1/air-quality";
let preferences = getPreferences();
let currentPlace = { name: "Coimbatore", admin1: "Tamil Nadu", country: "India", latitude: 11.0168, longitude: 76.9558 };
let currentData = null, searchController = null, searchTimer = null;

function setNotice(message, visible = true) { $("notice").textContent = message; $("notice").hidden = !visible; }
function setLoading(value) { $("loading-bar").hidden = !value; }
function celsius(value) { return preferences.unit === "fahrenheit" ? value * 9 / 5 + 32 : value; }
function temp(value) { return `${Math.round(celsius(value))}°`; }
function windValue(value) { return `${Math.round(value)} km/h`; }
function safeText(value) { return String(value ?? "").replace(/[&<>"']/g, ch => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch])); }
async function fetchJSON(url, signal) {
  const response = await fetch(url, { signal });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const detail = body?.reason || body?.error || `HTTP ${response.status}`;
    throw new Error(detail);
  }
  if (body?.error) throw new Error(body.reason || "The weather service returned an error.");
  return body;
}
function cacheKey(place) { return `${place.latitude.toFixed(2)},${place.longitude.toFixed(2)}`; }

async function searchPlaces(query) {
  if (searchController) searchController.abort();
  searchController = new AbortController();
  const url = `${GEO}?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
  const data = await fetchJSON(url, searchController.signal);
  return data.results || [];
}
function showSuggestions(places) {
  const list = $("suggestions"); list.replaceChildren();
  places.forEach(place => {
    const li = document.createElement("li"), button = document.createElement("button");
    button.type = "button";
    button.textContent = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
    button.addEventListener("click", () => {
      currentPlace = place; list.hidden = true; $("city-search").value = "";
      loadWeather();
    });
    li.append(button); list.append(li);
  });
  list.hidden = places.length === 0;
}
$("city-search").addEventListener("input", event => {
  const query = event.target.value.trim();
  clearTimeout(searchTimer);
  if (query.length < 2) { $("suggestions").hidden = true; return; }
  searchTimer = setTimeout(async () => {
    try { showSuggestions(await searchPlaces(query)); }
    catch (error) { if (error.name !== "AbortError") { console.error("City search error:", error); setNotice(`City suggestions failed: ${error.message}`); } }
  }, 350);
});
$("search-form").addEventListener("submit", async event => {
  event.preventDefault();
  const query = $("city-search").value.trim();
  if (!query) return;
  try {
    const places = await searchPlaces(query);
    if (!places.length) { setNotice("No matching city found. Try another spelling."); return; }
    currentPlace = places[0]; $("suggestions").hidden = true; $("city-search").value = "";
    await loadWeather();
  } catch (error) { if (error.name !== "AbortError") { console.error("City search error:", error); setNotice(`City search failed: ${error.message}`); } }
});
document.addEventListener("click", event => {
  if (!event.target.closest(".search-wrap")) $("suggestions").hidden = true;
});

async function loadWeather() {
  setLoading(true); setNotice("", false);
  $("city-heading").textContent = `${currentPlace.name}${currentPlace.admin1 ? ", " + currentPlace.admin1 : ""}`;
  const key = cacheKey(currentPlace);
  const cached = getCached(key);
  try {
    const params = new URLSearchParams({
      latitude: currentPlace.latitude, longitude: currentPlace.longitude,
      current: "temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m",
      hourly: "temperature_2m,weather_code,precipitation_probability,uv_index",
      daily: "weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max",
      timezone: "auto", forecast_days: "7"
    });
    const airParams = new URLSearchParams({
      latitude: currentPlace.latitude, longitude: currentPlace.longitude,
      current: "european_aqi,pm10,pm2_5", timezone: "auto"
    });
    const [weather, air] = await Promise.all([
      fetchJSON(`${FORECAST}?${params}`),
      fetchJSON(`${AIR}?${airParams}`).catch(() => null)
    ]);
    currentData = { weather, air }; saveCached(key, currentData);
    renderDashboard(currentData);
    $("updated-label").textContent = `Updated just now · ${currentPlace.country || "Selected location"}`;
  } catch (error) {
    console.error("Atmos weather loading error:", error);
    if (cached) {
      currentData = { weather: cached.weather, air: cached.air }; renderDashboard(currentData);
      setNotice("You are offline or the service is unavailable. Showing recently cached weather data.");
      $("updated-label").textContent = "Showing saved weather data";
    } else {
      setNotice(`Weather could not load: ${error.message}. Check your internet connection, then try again.`);
      $("condition-text").textContent = "Weather unavailable";
    }
  } finally { setLoading(false); updateFavoriteButton(); renderFavourites(); }
}
function renderDashboard(payload) {
  const { weather, air } = payload, now = weather.current, daily = weather.daily;
  const [description, icon] = weatherInfo(now.weather_code, now.is_day === 1);
  $("today-label").textContent = new Date().toLocaleDateString([], { weekday:"long", month:"long", day:"numeric" }).toUpperCase();
  $("current-date").textContent = new Date(now.time).toLocaleString([], { weekday:"long", hour:"2-digit", minute:"2-digit" });
  $("current-temp").textContent = temp(now.temperature_2m);
  $("feels-like").textContent = `Feels like ${temp(now.apparent_temperature)}`;
  $("condition-text").textContent = description; $("condition-pill").textContent = description;
  $("weather-art").textContent = icon;
  $("high-low").textContent = `H: ${temp(daily.temperature_2m_max[0])}   L: ${temp(daily.temperature_2m_min[0])}`;
  $("humidity").textContent = `${now.relative_humidity_2m}%`;
  $("wind").textContent = windValue(now.wind_speed_10m);
  $("pressure").textContent = `${Math.round(now.surface_pressure)} hPa`;
  const currentHourIndex = Math.max(0, weather.hourly.time.findIndex(t => t >= now.time));
  const currentUv = weather.hourly.uv_index?.[currentHourIndex] ?? daily.uv_index_max[0];
  $("uv").textContent = Number(currentUv).toFixed(1);
  $("sunrise").textContent = formatTime(daily.sunrise[0]); $("sunset").textContent = formatTime(daily.sunset[0]);
  const sunrise = new Date(daily.sunrise[0]).getTime(), sunset = new Date(daily.sunset[0]).getTime();
  const progress = Math.max(0, Math.min(100, (Date.now() - sunrise) / (sunset - sunrise) * 100));
  $("sun-progress").style.marginLeft = `${progress}%`;
  $("daylight-note").textContent = `${Math.max(0, Math.round((sunset - Date.now()) / 3600000))} hours until sunset (approx.)`;

  const hourly = weather.hourly, start = Math.max(0, hourly.time.findIndex(t => t >= now.time));
  const hourlyItems = hourly.time.slice(start, start + 24).map((time, i) => {
    const index = start + i, info = weatherInfo(hourly.weather_code[index], true);
    return { time: i === 0 ? "Now" : formatTime(time), temp: celsius(hourly.temperature_2m[index]), icon: info[1] };
  });
  renderHourly($("hourly-list"), hourlyItems, preferences.unit);
  drawTemperatureChart($("hourly-chart"), hourlyItems.map(item => item.temp));

  const dailyItems = daily.time.map((date, i) => {
    const info = weatherInfo(daily.weather_code[i], true);
    return { day: formatDay(date, i), icon: info[1], min: celsius(daily.temperature_2m_min[i]), max: celsius(daily.temperature_2m_max[i]) };
  });
  renderDaily($("daily-list"), dailyItems, preferences.unit);

  const aq = air?.current;
  $("aqi-value").textContent = aq?.european_aqi ?? "--";
  const aqi = aq?.european_aqi;
  $("aqi-label").textContent = aqi == null ? "Unavailable" : aqi <= 20 ? "Good" : aqi <= 40 ? "Fair" : aqi <= 60 ? "Moderate" : aqi <= 80 ? "Poor" : aqi <= 100 ? "Very poor" : "Extremely poor";
  $("aqi-description").textContent = "European AQI";
  $("pm25").textContent = aq?.pm2_5 == null ? "--" : `${aq.pm2_5} μg/m³`;
  $("pm10").textContent = aq?.pm10 == null ? "--" : `${aq.pm10} μg/m³`;
  document.body.classList.toggle("light", preferences.theme === "light");
  $("unit-button").textContent = preferences.unit === "celsius" ? "°C" : "°F";
  $("theme-button").textContent = preferences.theme === "dark" ? "☼" : "☾";
}
function updateFavoriteButton() {
  const saved = preferences.favourites.some(item => item.name === currentPlace.name && item.latitude === currentPlace.latitude);
  $("favorite-button").setAttribute("aria-pressed", String(saved));
  $("favorite-button").innerHTML = `${saved ? "★" : "☆"} <span>${saved ? "Saved city" : "Save city"}</span>`;
}
$("favorite-button").addEventListener("click", () => {
  const exists = preferences.favourites.some(item => item.latitude === currentPlace.latitude && item.longitude === currentPlace.longitude);
  preferences.favourites = exists
    ? preferences.favourites.filter(item => !(item.latitude === currentPlace.latitude && item.longitude === currentPlace.longitude))
    : [...preferences.favourites, { name: currentPlace.name, admin1: currentPlace.admin1 || "", country: currentPlace.country || "", latitude: currentPlace.latitude, longitude: currentPlace.longitude }];
  savePreferences(preferences); updateFavoriteButton(); renderFavourites();
});
function renderFavourites() {
  const container = $("favourites-list"); container.replaceChildren();
  if (!preferences.favourites.length) { container.innerHTML = '<p class="muted small">Save a city to see it here.</p>'; return; }
  preferences.favourites.forEach(place => {
    const row = document.createElement("div"); row.className = "favourite-city";
    const open = document.createElement("button"); open.textContent = `${place.name}${place.admin1 ? ", " + place.admin1 : ""}`;
    open.addEventListener("click", () => { currentPlace = place; loadWeather(); });
    const remove = document.createElement("button"); remove.className = "remove-fav"; remove.textContent = "×"; remove.setAttribute("aria-label", `Remove ${place.name}`);
    remove.addEventListener("click", () => {
      preferences.favourites = preferences.favourites.filter(item => item.latitude !== place.latitude || item.longitude !== place.longitude);
      savePreferences(preferences); renderFavourites(); updateFavoriteButton();
    });
    row.append(open, remove); container.append(row);
  });
}
$("unit-button").addEventListener("click", () => {
  preferences.unit = preferences.unit === "celsius" ? "fahrenheit" : "celsius";
  savePreferences(preferences); if (currentData) renderDashboard(currentData);
});
$("theme-button").addEventListener("click", () => {
  preferences.theme = preferences.theme === "dark" ? "light" : "dark";
  savePreferences(preferences); document.body.classList.toggle("light", preferences.theme === "light");
  $("theme-button").textContent = preferences.theme === "dark" ? "☼" : "☾";
});
$("location-button").addEventListener("click", () => {
  if (!("geolocation" in navigator)) { setNotice("Geolocation is not supported by this browser."); return; }
  setNotice("Requesting your location permission...");
  navigator.geolocation.getCurrentPosition(position => {
    currentPlace = { name: "My location", country: "", latitude: position.coords.latitude, longitude: position.coords.longitude };
    loadWeather();
  }, error => {
    const messages = { 1:"Location permission was denied. You can still search for a city.", 2:"Your location could not be determined.", 3:"Location request timed out. Please try again." };
    setNotice(messages[error.code] || "Unable to access your location.");
  }, { enableHighAccuracy:false, timeout:10000, maximumAge:300000 });
});
window.addEventListener("resize", () => {
  if (currentData) drawTemperatureChart($("hourly-chart"), currentData.weather.hourly.temperature_2m.slice(0, 24).map(celsius));
});
document.addEventListener("visibilitychange", () => { if (!document.hidden) { /* no automatic request burst */ } });

document.body.classList.toggle("light", preferences.theme === "light");
$("unit-button").textContent = preferences.unit === "celsius" ? "°C" : "°F";
$("theme-button").textContent = preferences.theme === "dark" ? "☼" : "☾";
renderFavourites();
loadWeather();
