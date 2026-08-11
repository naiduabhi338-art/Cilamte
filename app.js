/* ==========================================================================
   ATMOSPHERE LIVE WEATHER APP - JASCRIPT APPLICATION (FETCH API)
   ========================================================================== */

// --- Application State ---
const state = {
  currentLat: 51.5085, // Default: London
  currentLon: -0.1257,
  locationName: 'London',
  country: 'United Kingdom',
  unit: 'celsius', // 'celsius' or 'fahrenheit'
  weatherData: null,
  activeWeatherCode: 0,
  isDay: 1,
  searchDebounceTimer: null,
};

// --- WMO Weather Code Dictionary ---
const WMO_CODES = {
  0: { text: 'Clear Sky', icon: 'ph-sun', theme: 'sunny', nightIcon: 'ph-moon' },
  1: { text: 'Mainly Clear', icon: 'ph-sun-dim', theme: 'sunny', nightIcon: 'ph-moon-stars' },
  2: { text: 'Partly Cloudy', icon: 'ph-cloud-sun', theme: 'cloudy', nightIcon: 'ph-cloud-moon' },
  3: { text: 'Overcast', icon: 'ph-cloud', theme: 'cloudy', nightIcon: 'ph-cloud' },
  45: { text: 'Foggy', icon: 'ph-cloud-fog', theme: 'cloudy', nightIcon: 'ph-cloud-fog' },
  48: { text: 'Depositing Rime Fog', icon: 'ph-cloud-fog', theme: 'cloudy', nightIcon: 'ph-cloud-fog' },
  51: { text: 'Light Drizzle', icon: 'ph-cloud-drizzle', theme: 'rainy', nightIcon: 'ph-cloud-drizzle' },
  53: { text: 'Moderate Drizzle', icon: 'ph-cloud-drizzle', theme: 'rainy', nightIcon: 'ph-cloud-drizzle' },
  55: { text: 'Dense Drizzle', icon: 'ph-cloud-drizzle', theme: 'rainy', nightIcon: 'ph-cloud-drizzle' },
  61: { text: 'Slight Rain', icon: 'ph-cloud-rain', theme: 'rainy', nightIcon: 'ph-cloud-rain' },
  63: { text: 'Moderate Rain', icon: 'ph-cloud-rain', theme: 'rainy', nightIcon: 'ph-cloud-rain' },
  65: { text: 'Heavy Rain', icon: 'ph-cloud-rain', theme: 'rainy', nightIcon: 'ph-cloud-rain' },
  71: { text: 'Slight Snow', icon: 'ph-snowflake', theme: 'snowy', nightIcon: 'ph-snowflake' },
  73: { text: 'Moderate Snow', icon: 'ph-snowflake', theme: 'snowy', nightIcon: 'ph-snowflake' },
  75: { text: 'Heavy Snow', icon: 'ph-snowflake', theme: 'snowy', nightIcon: 'ph-snowflake' },
  80: { text: 'Rain Showers', icon: 'ph-cloud-rain', theme: 'rainy', nightIcon: 'ph-cloud-rain' },
  81: { text: 'Heavy Showers', icon: 'ph-cloud-rain', theme: 'rainy', nightIcon: 'ph-cloud-rain' },
  82: { text: 'Violent Showers', icon: 'ph-cloud-rain', theme: 'rainy', nightIcon: 'ph-cloud-rain' },
  95: { text: 'Thunderstorm', icon: 'ph-cloud-lightning', theme: 'stormy', nightIcon: 'ph-cloud-lightning' },
  96: { text: 'Thunderstorm with Hail', icon: 'ph-cloud-lightning', theme: 'stormy', nightIcon: 'ph-cloud-lightning' },
  99: { text: 'Heavy Thunderstorm', icon: 'ph-cloud-lightning', theme: 'stormy', nightIcon: 'ph-cloud-lightning' }
};

// --- DOM Elements ---
const DOM = {
  citySearch: document.getElementById('city-search'),
  clearSearchBtn: document.getElementById('clear-search-btn'),
  searchResults: document.getElementById('search-results'),
  locateBtn: document.getElementById('locate-btn'),
  unitToggle: document.getElementById('unit-toggle'),
  refreshBtn: document.getElementById('refresh-btn'),
  errorBanner: document.getElementById('error-banner'),
  errorMessage: document.getElementById('error-message'),
  errorCloseBtn: document.getElementById('error-close-btn'),
  
  // Hero Elements
  locationName: document.getElementById('location-name'),
  locationCountry: document.getElementById('location-country'),
  currentTime: document.getElementById('current-time'),
  mainWeatherIcon: document.getElementById('main-weather-icon'),
  currentTemp: document.getElementById('current-temp'),
  feelsLikeTemp: document.getElementById('feels-like-temp'),
  tempHigh: document.getElementById('temp-high'),
  tempLow: document.getElementById('temp-low'),
  currentCondition: document.getElementById('current-condition'),
  rainSummaryText: document.getElementById('rain-summary-text'),

  // Metrics Grid Elements
  humidityValue: document.getElementById('humidity-value'),
  humidityBar: document.getElementById('humidity-bar'),
  humidityTag: document.getElementById('humidity-tag'),
  dewPointText: document.getElementById('dew-point-text'),

  rainProbValue: document.getElementById('rain-prob-value'),
  rainProbBar: document.getElementById('rain-prob-bar'),
  rainRiskTag: document.getElementById('rain-risk-tag'),
  nextRainText: document.getElementById('next-rain-text'),

  windSpeedValue: document.getElementById('wind-speed-value'),
  windGustText: document.getElementById('wind-gust-text'),
  windLevelTag: document.getElementById('wind-level-tag'),
  compassArrow: document.getElementById('compass-arrow'),
  windDirText: document.getElementById('wind-dir-text'),

  upcomingRainValue: document.getElementById('upcoming-rain-value'),
  precipitationStatus: document.getElementById('precipitation-status'),
  rainIntensityPill: document.getElementById('rain-intensity-pill'),

  uvValue: document.getElementById('uv-value'),
  uvBar: document.getElementById('uv-bar'),
  uvTag: document.getElementById('uv-tag'),
  uvRecommendation: document.getElementById('uv-recommendation'),

  visibilityValue: document.getElementById('visibility-value'),
  pressureValue: document.getElementById('pressure-value'),

  // Rainfall Timeline & Forecast Tracks
  rainfallBarsWrapper: document.getElementById('rainfall-bars-wrapper'),
  hourlyCarouselTrack: document.getElementById('hourly-carousel-track'),
  hourlyPrevBtn: document.getElementById('hourly-prev-btn'),
  hourlyNextBtn: document.getElementById('hourly-next-btn'),
  dailyForecastList: document.getElementById('daily-forecast-list'),
  
  // Canvas
  weatherCanvas: document.getElementById('weather-canvas')
};

// --- Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  setupEventListeners();
  initCanvas();
  
  // Try HTML5 Geolocation on initial load, fallback to default London
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.currentLat = pos.coords.latitude;
        state.currentLon = pos.coords.longitude;
        reverseGeocode(state.currentLat, state.currentLon);
      },
      (err) => {
        console.warn('Geolocation access denied or unavailable, loading default city.');
        fetchWeatherData();
      },
      { timeout: 8000 }
    );
  } else {
    fetchWeatherData();
  }
});

// --- Event Listeners Setup ---
function setupEventListeners() {
  // Search Input with Debounce
  DOM.citySearch.addEventListener('input', (e) => {
    const query = e.target.value.trim();
    DOM.clearSearchBtn.style.display = query.length > 0 ? 'inline-flex' : 'none';

    clearTimeout(state.searchDebounceTimer);
    if (query.length < 2) {
      DOM.searchResults.style.display = 'none';
      return;
    }

    state.searchDebounceTimer = setTimeout(() => {
      searchLocations(query);
    }, 320);
  });

  DOM.clearSearchBtn.addEventListener('click', () => {
    DOM.citySearch.value = '';
    DOM.clearSearchBtn.style.display = 'none';
    DOM.searchResults.style.display = 'none';
  });

  // Hide search dropdown on click outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.search-box-container')) {
      DOM.searchResults.style.display = 'none';
    }
  });

  // Location GPS Button
  DOM.locateBtn.addEventListener('click', () => {
    if (!navigator.geolocation) {
      showError('Geolocation is not supported by your browser.');
      return;
    }
    DOM.locateBtn.classList.add('locate-active');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        state.currentLat = pos.coords.latitude;
        state.currentLon = pos.coords.longitude;
        reverseGeocode(state.currentLat, state.currentLon);
        DOM.locateBtn.classList.remove('locate-active');
      },
      (err) => {
        showError('Unable to retrieve your location.');
        DOM.locateBtn.classList.remove('locate-active');
      }
    );
  });

  // Unit Switcher Toggle
  DOM.unitToggle.addEventListener('click', (e) => {
    const btn = e.target.closest('.unit-btn');
    if (!btn) return;
    
    const selectedUnit = btn.dataset.unit;
    if (selectedUnit === state.unit) return;

    state.unit = selectedUnit;
    document.querySelectorAll('.unit-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');

    if (state.weatherData) {
      renderAllWeatherUI(state.weatherData);
    }
  });

  // Refresh Button
  DOM.refreshBtn.addEventListener('click', () => {
    DOM.refreshBtn.classList.add('spinning');
    fetchWeatherData().finally(() => {
      setTimeout(() => DOM.refreshBtn.classList.remove('spinning'), 600);
    });
  });

  // Error Banner Close
  DOM.errorCloseBtn.addEventListener('click', () => {
    DOM.errorBanner.style.display = 'none';
  });

  // Hourly Carousel Navigation Buttons
  DOM.hourlyPrevBtn.addEventListener('click', () => {
    DOM.hourlyCarouselTrack.scrollBy({ left: -240, behavior: 'smooth' });
  });

  DOM.hourlyNextBtn.addEventListener('click', () => {
    DOM.hourlyCarouselTrack.scrollBy({ left: 240, behavior: 'smooth' });
  });
}

// --- Weather Data Fetching Function (Core JS fetch()) ---
async function fetchWeatherData() {
  hideError();
  const lat = state.currentLat;
  const lon = state.currentLon;

  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,apparent_temperature,precipitation_probability,precipitation,weather_code,surface_pressure,cloud_cover,visibility,wind_speed_10m,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,precipitation_sum,precipitation_probability_max&timezone=auto`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP Error status: ${response.status}`);
    
    const data = await response.json();
    state.weatherData = data;
    state.activeWeatherCode = data.current.weather_code;
    state.isDay = data.current.is_day;

    renderAllWeatherUI(data);
    updateThemeAndParticles();

  } catch (err) {
    console.error('Error fetching live weather data:', err);
    showError('Failed to load weather data. Please try again later.');
  }
}

// --- Reverse Geocoding (Lat/Lon to City Name) ---
async function reverseGeocode(lat, lon) {
  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${lat.toFixed(2)},${lon.toFixed(2)}&count=1&language=en&format=json`;
    // Fallback search nearby
    const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
    if (res.ok) {
      const geo = await res.json();
      state.locationName = geo.city || geo.locality || geo.principalSubdivision || 'Current Location';
      state.country = geo.countryName || '';
    } else {
      state.locationName = 'Current Location';
      state.country = '';
    }
  } catch (e) {
    state.locationName = 'Current Location';
    state.country = '';
  }
  fetchWeatherData();
}

// --- Geocoding Search Locations ---
async function searchLocations(query) {
  const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=6&language=en&format=json`;
  
  try {
    const res = await fetch(url);
    if (!res.ok) return;

    const data = await res.json();
    if (!data.results || data.results.length === 0) {
      DOM.searchResults.innerHTML = `<div class="search-item"><span class="search-item-title">No locations found</span></div>`;
      DOM.searchResults.style.display = 'block';
      return;
    }

    DOM.searchResults.innerHTML = data.results.map(item => `
      <div class="search-item" data-lat="${item.latitude}" data-lon="${item.longitude}" data-name="${item.name}" data-country="${item.country || ''}">
        <span class="search-item-flag">📍</span>
        <div>
          <div class="search-item-title">${item.name}</div>
          <div class="search-item-sub">${[item.admin1, item.country].filter(Boolean).join(', ')}</div>
        </div>
      </div>
    `).join('');

    DOM.searchResults.style.display = 'block';

    // Add click events to search result items
    document.querySelectorAll('.search-item').forEach(el => {
      el.addEventListener('click', () => {
        state.currentLat = parseFloat(el.dataset.lat);
        state.currentLon = parseFloat(el.dataset.lon);
        state.locationName = el.dataset.name;
        state.country = el.dataset.country;

        DOM.citySearch.value = '';
        DOM.clearSearchBtn.style.display = 'none';
        DOM.searchResults.style.display = 'none';

        fetchWeatherData();
      });
    });

  } catch (err) {
    console.error('Error during geocoding search:', err);
  }
}

// --- Render All Dashboard UI Sections ---
function renderAllWeatherUI(data) {
  const current = data.current;
  const hourly = data.hourly;
  const daily = data.daily;

  // Find Current Hour Index in hourly dataset
  const now = new Date();
  const currentHourIdx = findCurrentHourIndex(hourly.time, now);

  // 1. Render Location & Date/Time
  DOM.locationName.textContent = state.locationName;
  DOM.locationCountry.textContent = state.country ? state.country : `${state.currentLat.toFixed(2)}°, ${state.currentLon.toFixed(2)}°`;
  DOM.currentTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', weekday: 'short', month: 'short', day: 'numeric' });

  // 2. Render Hero Temperature & Weather Condition
  const weatherInfo = WMO_CODES[current.weather_code] || { text: 'Unknown', icon: 'ph-sun', theme: 'sunny' };
  const iconClass = (state.isDay === 0 && weatherInfo.nightIcon) ? weatherInfo.nightIcon : weatherInfo.icon;
  
  DOM.mainWeatherIcon.innerHTML = `<i class="ph-fill ${iconClass}"></i>`;
  DOM.currentTemp.textContent = formatTemp(current.temperature_2m);
  DOM.feelsLikeTemp.textContent = formatTemp(current.apparent_temperature);
  DOM.tempHigh.textContent = formatTemp(daily.temperature_2m_max[0]);
  DOM.tempLow.textContent = formatTemp(daily.temperature_2m_min[0]);
  DOM.currentCondition.textContent = weatherInfo.text;

  // Upcoming Rain Alert Text Summary
  const upcoming24hRain = hourly.precipitation.slice(currentHourIdx, currentHourIdx + 24).reduce((sum, val) => sum + val, 0);
  const maxRainProb24h = Math.max(...hourly.precipitation_probability.slice(currentHourIdx, currentHourIdx + 24));
  
  if (upcoming24hRain > 0.5) {
    DOM.rainSummaryText.innerHTML = `<i class="ph-bold ph-cloud-rain"></i> Rain expected (${formatPrecip(upcoming24hRain)} total next 24h, up to ${maxRainProb24h}% chance).`;
  } else {
    DOM.rainSummaryText.innerHTML = `<i class="ph-bold ph-sun"></i> Dry conditions expected for the next 24 hours.`;
  }

  // 3. Render Humidity Card
  const humidity = current.relative_humidity_2m;
  DOM.humidityValue.textContent = `${humidity}%`;
  DOM.humidityBar.style.width = `${humidity}%`;
  DOM.dewPointText.textContent = `Dew point: ${formatTemp(hourly.dew_point_2m[currentHourIdx] || 10)}`;
  if (humidity < 30) DOM.humidityTag.textContent = 'Dry';
  else if (humidity <= 60) DOM.humidityTag.textContent = 'Ideal';
  else DOM.humidityTag.textContent = 'High';

  // 4. Render Rain Probability Card
  const currentRainProb = hourly.precipitation_probability[currentHourIdx] || 0;
  DOM.rainProbValue.textContent = `${currentRainProb}%`;
  DOM.rainProbBar.style.width = `${currentRainProb}%`;
  
  // Find next hour with rain > 30%
  let nextRainHourStr = 'No rain expected soon';
  for (let i = currentHourIdx; i < currentHourIdx + 24; i++) {
    if (hourly.precipitation_probability[i] >= 40) {
      const rainTime = new Date(hourly.time[i]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      nextRainHourStr = `Rain likely around ${rainTime} (${hourly.precipitation_probability[i]}%)`;
      break;
    }
  }
  DOM.nextRainText.textContent = nextRainHourStr;
  DOM.rainRiskTag.textContent = currentRainProb > 60 ? 'High Risk' : (currentRainProb > 25 ? 'Moderate Risk' : 'Low Risk');

  // 5. Render Wind Speed Card
  const windSpeed = current.wind_speed_10m;
  DOM.windSpeedValue.innerHTML = `${formatSpeed(windSpeed)} <small>${state.unit === 'celsius' ? 'km/h' : 'mph'}</small>`;
  DOM.windGustText.textContent = `Gusts up to ${formatSpeed(current.wind_gusts_10m || windSpeed * 1.3)} ${state.unit === 'celsius' ? 'km/h' : 'mph'}`;
  DOM.compassArrow.style.transform = `rotate(${current.wind_direction_10m}deg)`;
  DOM.windDirText.textContent = getCardinalDirection(current.wind_direction_10m);
  DOM.windLevelTag.textContent = windSpeed > 40 ? 'Strong Wind' : (windSpeed > 20 ? 'Moderate' : 'Gentle');

  // 6. Render Upcoming Rainfall Card
  DOM.upcomingRainValue.innerHTML = `${formatPrecip(upcoming24hRain)} <small>${state.unit === 'celsius' ? 'mm' : 'in'}</small>`;
  if (upcoming24hRain === 0) {
    DOM.rainIntensityPill.innerHTML = `<i class="ph-bold ph-sun"></i> Dry conditions`;
    DOM.rainIntensityPill.style.color = '#34d399';
  } else if (upcoming24hRain < 5) {
    DOM.rainIntensityPill.innerHTML = `<i class="ph-bold ph-cloud-drizzle"></i> Light precipitation`;
    DOM.rainIntensityPill.style.color = '#38bdf8';
  } else {
    DOM.rainIntensityPill.innerHTML = `<i class="ph-bold ph-cloud-rain"></i> Heavy rainfall expected`;
    DOM.rainIntensityPill.style.color = '#f43f5e';
  }

  // 7. Render UV Index Card
  const uv = hourly.uv_index[currentHourIdx] || 0;
  DOM.uvValue.textContent = uv.toFixed(1);
  DOM.uvBar.style.width = `${Math.min((uv / 11) * 100, 100)}%`;
  if (uv <= 2) { DOM.uvTag.textContent = 'Low'; DOM.uvRecommendation.textContent = 'No protection required'; }
  else if (uv <= 5) { DOM.uvTag.textContent = 'Moderate'; DOM.uvRecommendation.textContent = 'Wear sunglasses & SPF'; }
  else if (uv <= 7) { DOM.uvTag.textContent = 'High'; DOM.uvRecommendation.textContent = 'Seek shade during midday'; }
  else { DOM.uvTag.textContent = 'Very High'; DOM.uvRecommendation.textContent = 'Avoid sun exposure'; }

  // 8. Render Visibility & Pressure
  const visibilityKm = (hourly.visibility[currentHourIdx] || 10000) / 1000;
  DOM.visibilityValue.textContent = `${state.unit === 'celsius' ? visibilityKm.toFixed(1) + ' km' : (visibilityKm * 0.621371).toFixed(1) + ' mi'}`;
  DOM.pressureValue.textContent = `${Math.round(current.surface_pressure)} hPa`;

  // 9. Render Rainfall Timeline Visualizer Chart
  renderRainfallTimeline(hourly, currentHourIdx);

  // 10. Render Hourly Forecast Carousel (Next 24 Hours)
  renderHourlyCarousel(hourly, currentHourIdx);

  // 11. Render 7-Day Daily Forecast List
  renderDailyForecast(daily);
}

// --- Render 24-Hour Upcoming Rainfall Timeline Bar Chart ---
function renderRainfallTimeline(hourly, startIdx) {
  const container = DOM.rainfallBarsWrapper;
  container.innerHTML = '';

  const hoursToDisplay = 24;
  const maxRainVal = Math.max(...hourly.precipitation.slice(startIdx, startIdx + hoursToDisplay), 2.5);

  for (let i = 0; i < hoursToDisplay; i++) {
    const idx = startIdx + i;
    if (idx >= hourly.time.length) break;

    const timeStr = new Date(hourly.time[idx]).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const rainVal = hourly.precipitation[idx] || 0;
    const probVal = hourly.precipitation_probability[idx] || 0;

    const heightPct = Math.max((rainVal / maxRainVal) * 100, probVal > 0 ? 8 : 4);

    const col = document.createElement('div');
    col.className = 'rain-bar-col';
    col.innerHTML = `
      <div class="bar-tooltip">${timeStr}<br>Rain: ${formatPrecip(rainVal)} (${probVal}%)</div>
      ${rainVal > 0 ? `<div class="rain-bar-val">${formatPrecip(rainVal)}</div>` : ''}
      <div class="rain-bar-fill" style="height: ${heightPct}%; ${rainVal === 0 ? 'background: rgba(255,255,255,0.08)' : ''}"></div>
      <div class="rain-bar-time">${i === 0 ? 'Now' : timeStr.split(':')[0]}</div>
    `;
    container.appendChild(col);
  }
}

// --- Render Hourly Carousel Track ---
function renderHourlyCarousel(hourly, startIdx) {
  const track = DOM.hourlyCarouselTrack;
  track.innerHTML = '';

  const hoursToDisplay = 24;
  for (let i = 0; i < hoursToDisplay; i++) {
    const idx = startIdx + i;
    if (idx >= hourly.time.length) break;

    const date = new Date(hourly.time[idx]);
    const timeStr = i === 0 ? 'Now' : date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const temp = hourly.temperature_2m[idx];
    const rainProb = hourly.precipitation_probability[idx] || 0;
    const wCode = hourly.weather_code[idx];

    const wInfo = WMO_CODES[wCode] || { icon: 'ph-sun' };
    const hourNum = date.getHours();
    const isHourDay = hourNum >= 6 && hourNum < 20 ? 1 : 0;
    const iconClass = (isHourDay === 0 && wInfo.nightIcon) ? wInfo.nightIcon : wInfo.icon;

    const card = document.createElement('div');
    card.className = `hourly-card ${i === 0 ? 'active' : ''}`;
    card.innerHTML = `
      <span class="hourly-time">${timeStr}</span>
      <i class="ph-fill ${iconClass} hourly-icon"></i>
      <span class="hourly-temp">${formatTemp(temp)}</span>
      <span class="hourly-rain"><i class="ph-bold ph-drop"></i> ${rainProb}%</span>
    `;
    track.appendChild(card);
  }
}

// --- Render 7-Day Extended Forecast ---
function renderDailyForecast(daily) {
  const list = DOM.dailyForecastList;
  list.innerHTML = '';

  const globalMin = Math.min(...daily.temperature_2m_min);
  const globalMax = Math.max(...daily.temperature_2m_max);
  const totalRange = Math.max(globalMax - globalMin, 1);

  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(daily.time[i]);
    const dayName = i === 0 ? 'Today' : (i === 1 ? 'Tomorrow' : date.toLocaleDateString([], { weekday: 'short' }));
    
    const minTemp = daily.temperature_2m_min[i];
    const maxTemp = daily.temperature_2m_max[i];
    const rainProb = daily.precipitation_probability_max[i] || 0;
    const wCode = daily.weather_code[i];

    const wInfo = WMO_CODES[wCode] || { text: 'Clear', icon: 'ph-sun' };

    // Calculate bar range percentages
    const leftPct = ((minTemp - globalMin) / totalRange) * 100;
    const widthPct = Math.max(((maxTemp - minTemp) / totalRange) * 100, 10);

    const item = document.createElement('div');
    item.className = 'daily-item';
    item.innerHTML = `
      <span class="daily-day">${dayName}</span>
      <div class="daily-condition">
        <i class="ph-fill ${wInfo.icon}"></i>
        <span>${wInfo.text}</span>
      </div>
      <span class="daily-rain"><i class="ph-bold ph-drop"></i> ${rainProb}%</span>
      <div class="daily-temp-bar-container">
        <span class="temp-min">${formatTemp(minTemp)}</span>
        <div class="temp-range-track">
          <div class="temp-range-fill" style="left: ${leftPct}%; width: ${widthPct}%;"></div>
        </div>
        <span class="temp-max">${formatTemp(maxTemp)}</span>
      </div>
    `;
    list.appendChild(item);
  }
}

// --- Theme & Particle Canvas Manager ---
function updateThemeAndParticles() {
  const code = state.activeWeatherCode;
  const weatherInfo = WMO_CODES[code] || { theme: 'sunny' };
  
  let themeName = weatherInfo.theme;
  if (state.isDay === 0 && (themeName === 'sunny' || themeName === 'cloudy')) {
    themeName = 'night';
  }

  document.body.className = `weather-theme-${themeName}`;
  setCanvasParticles(themeName);
}

// --- Helper Conversion Formatting Functions ---
function formatTemp(valC) {
  if (valC === undefined || valC === null) return '--°';
  if (state.unit === 'fahrenheit') {
    const valF = (valC * 9/5) + 32;
    return `${Math.round(valF)}°`;
  }
  return `${Math.round(valC)}°`;
}

function formatSpeed(valKmH) {
  if (valKmH === undefined) return '--';
  if (state.unit === 'fahrenheit') {
    return Math.round(valKmH * 0.621371);
  }
  return Math.round(valKmH);
}

function formatPrecip(valMm) {
  if (valMm === undefined) return '0.0';
  if (state.unit === 'fahrenheit') {
    return (valMm * 0.0393701).toFixed(2);
  }
  return valMm.toFixed(1);
}

function getCardinalDirection(angle) {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return directions[Math.round(angle / 45) % 8];
}

function findCurrentHourIndex(timesArray, now) {
  const currentIsoPrefix = now.toISOString().slice(0, 13);
  const idx = timesArray.findIndex(t => t.startsWith(currentIsoPrefix));
  return idx !== -1 ? idx : 0;
}

function showError(msg) {
  DOM.errorMessage.textContent = msg;
  DOM.errorBanner.style.display = 'flex';
}

function hideError() {
  DOM.errorBanner.style.display = 'none';
}

// --- Canvas 2D Particle Background System ---
let canvasCtx = null;
let particles = [];
let animFrameId = null;
let activeThemeType = 'sunny';

function initCanvas() {
  const canvas = DOM.weatherCanvas;
  if (!canvas) return;
  canvasCtx = canvas.getContext('2d');

  const resize = () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  };
  window.addEventListener('resize', resize);
  resize();
}

function setCanvasParticles(type) {
  activeThemeType = type;
  particles = [];
  const canvas = DOM.weatherCanvas;
  if (!canvas || !canvasCtx) return;

  const count = type === 'rainy' || type === 'stormy' ? 120 : (type === 'snowy' ? 70 : 35);
  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      length: Math.random() * 18 + 8,
      speedY: Math.random() * 8 + 6,
      speedX: (Math.random() - 0.5) * 1.5,
      radius: Math.random() * 3 + 1,
      opacity: Math.random() * 0.6 + 0.2
    });
  }

  if (animFrameId) cancelAnimationFrame(animFrameId);
  animateCanvas();
}

function animateCanvas() {
  const canvas = DOM.weatherCanvas;
  if (!canvas || !canvasCtx) return;

  canvasCtx.clearRect(0, 0, canvas.width, canvas.height);

  if (activeThemeType === 'rainy' || activeThemeType === 'stormy') {
    canvasCtx.strokeStyle = 'rgba(186, 230, 253, 0.4)';
    canvasCtx.lineWidth = 1.2;
    particles.forEach(p => {
      canvasCtx.beginPath();
      canvasCtx.moveTo(p.x, p.y);
      canvasCtx.lineTo(p.x + p.speedX, p.y + p.length);
      canvasCtx.stroke();

      p.y += p.speedY;
      p.x += p.speedX;

      if (p.y > canvas.height) {
        p.y = -20;
        p.x = Math.random() * canvas.width;
      }
    });
  } else if (activeThemeType === 'snowy') {
    particles.forEach(p => {
      canvasCtx.fillStyle = `rgba(255, 255, 255, ${p.opacity})`;
      canvasCtx.beginPath();
      canvasCtx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      canvasCtx.fill();

      p.y += p.speedY * 0.25;
      p.x += Math.sin(p.y * 0.02) * 0.8;

      if (p.y > canvas.height) {
        p.y = -10;
        p.x = Math.random() * canvas.width;
      }
    });
  } else {
    // Subtle floating dust/light ambient particles
    particles.forEach(p => {
      canvasCtx.fillStyle = `rgba(255, 255, 255, ${p.opacity * 0.3})`;
      canvasCtx.beginPath();
      canvasCtx.arc(p.x, p.y, p.radius * 1.5, 0, Math.PI * 2);
      canvasCtx.fill();

      p.y -= p.speedY * 0.05;
      if (p.y < 0) p.y = canvas.height + 10;
    });
  }

  animFrameId = requestAnimationFrame(animateCanvas);
}
