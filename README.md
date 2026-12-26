# Atmos — Weather Dashboard

A responsive weather dashboard built with **HTML5, CSS3 and vanilla JavaScript (ES modules)**. It uses the keyless Open-Meteo APIs for geocoding, forecasts and air-quality information.

## Live links
- Primary deployment (Netlify): add your deployed URL here.
- Backup deployment (Vercel): add your deployed URL here.
- Public GitHub repository: add your repository URL here.

## Features
- City search with type-ahead suggestions, debounce and stale-request cancellation.
- Current weather, feels-like temperature, humidity, wind, pressure and UV index.
- 24-hour forecast with a hand-drawn Canvas temperature chart.
- Seven-day forecast with daily minimum and maximum temperatures.
- European AQI, PM2.5 and PM10 readings when available.
- Geolocation with permission-denied and error messages.
- Celsius/Fahrenheit toggle, saved favourite cities and light/dark theme.
- Local caching with a 15-minute freshness window and an offline fallback message.
- Responsive layout designed for small mobile screens and desktop screens.

## Technology rules
This project uses semantic HTML, custom CSS and browser-native JavaScript only. No frontend framework, CSS framework, jQuery, backend, database or paid API is used.

## Folder structure
```text
weather-app/
├── index.html
├── pages/
├── css/
│   ├── style.css
│   └── responsive.css
├── js/
│   ├── app.js
│   ├── storage.js
│   └── ui.js
├── assets/
│   ├── images/
│   ├── icons/
│   └── fonts/
├── data/
│   └── seed.json
├── README.md
├── .gitignore
├── netlify.toml
└── vercel.json
```

## Run locally
Because JavaScript modules are used, open the folder through a local web server rather than directly opening `index.html`.

### VS Code
1. Open the `weather-app` folder in VS Code.
2. Install the **Live Server** extension if it is not already installed.
3. Right-click `index.html` and choose **Open with Live Server**.
4. The browser opens the dashboard. No environment file or API key is needed.

Alternative: run `python -m http.server 5500` from the project folder, then open `http://localhost:5500`.

## APIs and attribution
- Geocoding: `https://geocoding-api.open-meteo.com/v1/search`
- Forecast: `https://api.open-meteo.com/v1/forecast`
- Air quality: `https://air-quality-api.open-meteo.com/v1/air-quality`
- Provider: [Open-Meteo](https://open-meteo.com/)

Please review Open-Meteo's current [terms](https://open-meteo.com/en/terms) and [pricing/rate-limit policy](https://open-meteo.com/en/pricing) before public or high-traffic use. This student project uses the free, non-commercial endpoints and does not include a private API key.

## Deployment

### Netlify (primary)
1. Push this folder to a public GitHub repository.
2. In Netlify, choose **Add new site → Import an existing project**.
3. Connect GitHub and select this repository.
4. Build command: leave blank. Publish directory: `.`.
5. Deploy and copy the HTTPS URL into this README.

### Vercel (backup)
1. Import the same GitHub repository into Vercel.
2. Framework preset: **Other**.
3. Build command: leave blank. Output directory: `.`.
4. Deploy and copy the HTTPS URL into this README.

## Team
| Member name | Responsibility |
|---|---|
| Add member name | UI and layout |
| Add member name | API integration |
| Add member name | Testing and documentation |

## Screenshots
Add screenshots of the desktop dashboard and mobile layout here before submission.

## Known limitations
- AQI can be unavailable for some coordinates or during API outages.
- Browser geolocation generally requires HTTPS or localhost and explicit user permission.
- Offline support shows the most recently cached weather response; it is not a full offline forecast engine.
- Open-Meteo free API availability and rate limits are controlled by the provider.
