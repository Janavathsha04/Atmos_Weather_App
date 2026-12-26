export const weatherInfo = (code, isDay = true) => {
  const map = {
    0: ["Clear sky", isDay ? "☀️" : "🌙"], 1: ["Mainly clear", isDay ? "🌤️" : "🌙"],
    2: ["Partly cloudy", "⛅"], 3: ["Overcast", "☁️"], 45: ["Fog", "🌫️"], 48: ["Rime fog", "🌫️"],
    51: ["Light drizzle", "🌦️"], 53: ["Drizzle", "🌦️"], 55: ["Heavy drizzle", "🌧️"],
    61: ["Light rain", "🌦️"], 63: ["Rain", "🌧️"], 65: ["Heavy rain", "🌧️"],
    71: ["Light snow", "🌨️"], 73: ["Snow", "❄️"], 75: ["Heavy snow", "❄️"],
    80: ["Rain showers", "🌦️"], 81: ["Showers", "🌧️"], 82: ["Heavy showers", "⛈️"],
    95: ["Thunderstorm", "⛈️"], 96: ["Thunderstorm with hail", "⛈️"], 99: ["Severe thunderstorm", "⛈️"]
  };
  return map[code] || ["Unknown conditions", "🌡️"];
};
export const formatTime = value => value ? new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "--:--";
export const formatDay = (value, index) => index === 0 ? "Today" : new Date(value + "T12:00:00").toLocaleDateString([], { weekday: "short" });
export function renderHourly(container, hourly, unit) {
  container.replaceChildren();
  hourly.forEach(item => {
    const node = document.createElement("div");
    node.className = "hour-item";
    node.innerHTML = `<span class="muted">${item.time}</span><span class="hour-icon">${item.icon}</span><strong>${Math.round(item.temp)}°</strong>`;
    container.append(node);
  });
}
export function renderDaily(container, daily, unit) {
  container.replaceChildren();
  daily.forEach(item => {
    const row = document.createElement("div");
    row.className = "day-row";
    row.innerHTML = `<span>${item.day}</span><span class="day-icon">${item.icon}</span><span class="muted">${Math.round(item.min)}°</span><span class="day-range" aria-label="Daily temperature range"></span><strong>${Math.round(item.max)}°</strong>`;
    container.append(row);
  });
}
export function drawTemperatureChart(canvas, values) {
  const ctx = canvas.getContext("2d");
  const width = canvas.clientWidth || 500, height = 110, dpr = window.devicePixelRatio || 1;
  canvas.width = width * dpr; canvas.height = height * dpr; ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, width, height);
  if (!values.length) return;
  const min = Math.min(...values) - 2, max = Math.max(...values) + 2;
  const points = values.map((v, i) => ({ x: 5 + i * (width - 10) / Math.max(1, values.length - 1), y: height - 12 - ((v - min) / Math.max(1, max - min)) * (height - 28) }));
  const css = getComputedStyle(document.body);
  ctx.strokeStyle = css.getPropertyValue("--accent").trim() || "#8bd8ff";
  ctx.lineWidth = 2.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
  ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.stroke();
  points.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2); ctx.fillStyle = ctx.strokeStyle; ctx.fill(); });
}
