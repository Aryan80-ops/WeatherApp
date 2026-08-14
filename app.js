/**
 * ATMOS WEATHER APPLICATION
 * Live Weather API powered by Open-Meteo & Open-Meteo Geocoding
 */

// Application State
const state = {
    unit: 'celsius', // 'celsius' or 'fahrenheit'
    currentLocation: {
        name: 'London',
        country: 'United Kingdom',
        lat: 51.5074,
        lon: -0.1278
    },
    weatherData: null,
    favorites: JSON.parse(localStorage.getItem('atmos_favorites')) || [
        { name: 'London', country: 'United Kingdom', lat: 51.5074, lon: -0.1278 },
        { name: 'Tokyo', country: 'Japan', lat: 35.6762, lon: 139.6503 },
        { name: 'New York', country: 'United States', lat: 40.7128, lon: -74.0060 }
    ]
};

// WMO Weather Interpretation Code Map
const WMO_CODES = {
    0: { label: 'Clear Sky', icon: 'clear-day', bg: 'sunny', particle: 'sun' },
    1: { label: 'Mainly Clear', icon: 'clear-day', bg: 'sunny', particle: 'sun' },
    2: { label: 'Partly Cloudy', icon: 'partly-cloudy', bg: 'cloudy', particle: 'cloud' },
    3: { label: 'Overcast', icon: 'cloudy', bg: 'cloudy', particle: 'cloud' },
    45: { label: 'Foggy', icon: 'fog', bg: 'cloudy', particle: 'cloud' },
    48: { label: 'Depositing Rime Fog', icon: 'fog', bg: 'cloudy', particle: 'cloud' },
    51: { label: 'Light Drizzle', icon: 'rain', bg: 'rainy', particle: 'rain' },
    53: { label: 'Moderate Drizzle', icon: 'rain', bg: 'rainy', particle: 'rain' },
    55: { label: 'Dense Drizzle', icon: 'rain', bg: 'rainy', particle: 'rain' },
    61: { label: 'Slight Rain', icon: 'rain', bg: 'rainy', particle: 'rain' },
    63: { label: 'Moderate Rain', icon: 'rain', bg: 'rainy', particle: 'rain' },
    65: { label: 'Heavy Rain', icon: 'rain', bg: 'rainy', particle: 'rain' },
    71: { label: 'Slight Snow', icon: 'snow', bg: 'snowy', particle: 'snow' },
    73: { label: 'Moderate Snow', icon: 'snow', bg: 'snowy', particle: 'snow' },
    75: { label: 'Heavy Snow', icon: 'snow', bg: 'snowy', particle: 'snow' },
    80: { label: 'Light Showers', icon: 'rain', bg: 'rainy', particle: 'rain' },
    81: { label: 'Moderate Showers', icon: 'rain', bg: 'rainy', particle: 'rain' },
    82: { label: 'Violent Showers', icon: 'rain', bg: 'rainy', particle: 'rain' },
    95: { label: 'Thunderstorm', icon: 'thunderstorm', bg: 'thunder', particle: 'rain' },
    96: { label: 'Thunderstorm with Hail', icon: 'thunderstorm', bg: 'thunder', particle: 'rain' },
    99: { label: 'Heavy Thunderstorm', icon: 'thunderstorm', bg: 'thunder', particle: 'rain' }
};

// DOM Elements
let searchInput, autocompleteList, favoritesContainer, loadingOverlay;
let canvas, ctx, animationFrameId;

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    initDOMElements();
    initCanvas();
    setupEventListeners();
    renderFavorites();
    fetchWeatherData(state.currentLocation.lat, state.currentLocation.lon, state.currentLocation.name, state.currentLocation.country);
});

function initDOMElements() {
    searchInput = document.getElementById('search-input');
    autocompleteList = document.getElementById('autocomplete-list');
    favoritesContainer = document.getElementById('favorites-container');
    loadingOverlay = document.getElementById('loading-overlay');
}

// Canvas Dynamic Background Engine
function initCanvas() {
    canvas = document.getElementById('weather-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
}

function resizeCanvas() {
    if (!canvas) return;
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
}

let particles = [];

function startParticleAnimation(type, isNight = false) {
    if (animationFrameId) cancelAnimationFrame(animationFrameId);
    particles = [];
    if (!canvas || !ctx) return;

    const count = type === 'rain' ? 120 : type === 'snow' ? 80 : 35;
    for (let i = 0; i < count; i++) {
        particles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            length: Math.random() * 20 + 10,
            speed: Math.random() * 8 + 4,
            radius: Math.random() * 3 + 1,
            opacity: Math.random() * 0.7 + 0.3,
            vx: Math.random() * 2 - 1,
            vy: Math.random() * 1.5 + 0.5
        });
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        if (isNight) {
            // Render twinkling stars
            particles.forEach(p => {
                ctx.fillStyle = `rgba(255, 255, 255, ${p.opacity * Math.abs(Math.sin(Date.now() * 0.002 + p.x))})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                ctx.fill();
            });
        } else if (type === 'rain') {
            // Render rain drops
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            particles.forEach(p => {
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x - p.vx * 2, p.y + p.length);
                p.y += p.speed;
                p.x += p.vx;
                if (p.y > canvas.height) {
                    p.y = -20;
                    p.x = Math.random() * canvas.width;
                }
            });
            ctx.stroke();
        } else if (type === 'snow') {
            // Render snowflakes
            ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
            particles.forEach(p => {
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.radius * 1.5, 0, Math.PI * 2);
                ctx.fill();
                p.y += p.vy * 1.5;
                p.x += Math.sin(p.y * 0.02) * 0.8;
                if (p.y > canvas.height) {
                    p.y = -10;
                    p.x = Math.random() * canvas.width;
                }
            });
        }

        animationFrameId = requestAnimationFrame(animate);
    }

    animate();
}

// Event Listeners
function setupEventListeners() {
    // Search Autocomplete Debounce
    let debounceTimer;
    searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        const query = e.target.value.trim();
        if (query.length < 2) {
            autocompleteList.classList.remove('active');
            return;
        }
        debounceTimer = setTimeout(() => searchCities(query), 300);
    });

    document.addEventListener('click', (e) => {
        if (!e.target.closest('.search-wrapper')) {
            autocompleteList.classList.remove('active');
        }
    });

    // GPS Geolocation Button
    document.getElementById('geo-btn').addEventListener('click', getUserLocation);

    // Unit Switcher Toggle
    document.getElementById('unit-celsius').addEventListener('click', () => setUnit('celsius'));
    document.getElementById('unit-fahrenheit').addEventListener('click', () => setUnit('fahrenheit'));

    // Favorite Button Toggle
    document.getElementById('fav-btn').addEventListener('click', toggleCurrentFavorite);
}

// Unit Switching
function setUnit(unit) {
    if (state.unit === unit) return;
    state.unit = unit;
    document.getElementById('unit-celsius').classList.toggle('active', unit === 'celsius');
    document.getElementById('unit-fahrenheit').classList.toggle('active', unit === 'fahrenheit');
    
    if (state.weatherData) {
        renderWeatherUI(state.weatherData);
    }
}

// Fetch City Search Autocomplete via Open-Meteo Geocoding API
async function searchCities(query) {
    try {
        const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`);
        const data = await res.json();
        
        if (!data.results || data.results.length === 0) {
            autocompleteList.classList.remove('active');
            return;
        }

        autocompleteList.innerHTML = data.results.map(city => `
            <div class="autocomplete-item" data-lat="${city.latitude}" data-lon="${city.longitude}" data-name="${city.name}" data-country="${city.country || ''}">
                <div>
                    <strong>${city.name}</strong> ${city.admin1 ? `, ${city.admin1}` : ''}
                </div>
                <span class="country-flag">${city.country || ''}</span>
            </div>
        `).join('');

        autocompleteList.classList.add('active');

        autocompleteList.querySelectorAll('.autocomplete-item').forEach(item => {
            item.addEventListener('click', () => {
                const lat = parseFloat(item.dataset.lat);
                const lon = parseFloat(item.dataset.lon);
                const name = item.dataset.name;
                const country = item.dataset.country;

                state.currentLocation = { name, country, lat, lon };
                searchInput.value = `${name}, ${country}`;
                autocompleteList.classList.remove('active');
                fetchWeatherData(lat, lon, name, country);
            });
        });
    } catch (err) {
        console.error('Error fetching city autocomplete:', err);
    }
}

// Browser Geolocation
function getUserLocation() {
    if (!navigator.geolocation) {
        alert('Geolocation is not supported by your browser.');
        return;
    }

    showLoading(true);
    navigator.geolocation.getCurrentPosition(
        async (pos) => {
            const lat = pos.coords.latitude;
            const lon = pos.coords.longitude;

            // Reverse Geocode
            try {
                const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${lat.toFixed(2)},${lon.toFixed(2)}&count=1`);
                const data = await res.json();
                const cityName = data.results && data.results[0] ? data.results[0].name : 'Your Location';
                const country = data.results && data.results[0] ? data.results[0].country : '';

                state.currentLocation = { name: cityName, country, lat, lon };
                searchInput.value = `${cityName}${country ? `, ${country}` : ''}`;
                fetchWeatherData(lat, lon, cityName, country);
            } catch {
                fetchWeatherData(lat, lon, 'Your Location', '');
            }
        },
        (err) => {
            showLoading(false);
            alert('Unable to retrieve your location: ' + err.message);
        }
    );
}

// Fetch Full Weather Data from Open-Meteo
async function fetchWeatherData(lat, lon, name, country) {
    showLoading(true);
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,surface_pressure,wind_speed_10m,wind_direction_10m,uv_index&hourly=temperature_2m,relative_humidity_2m,weather_code,precipitation_probability,uv_index&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max,precipitation_sum&timezone=auto`;

        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch weather data');
        const data = await res.json();

        state.weatherData = data;
        state.currentLocation = { name, country, lat, lon };
        
        renderWeatherUI(data);
        showLoading(false);
    } catch (err) {
        showLoading(false);
        alert('Error fetching weather data. Please try again.');
        console.error(err);
    }
}

// UI Rendering Engine
function renderWeatherUI(data) {
    const current = data.current;
    const daily = data.daily;
    const hourly = data.hourly;
    const isNight = current.is_day === 0;

    const wmo = WMO_CODES[current.weather_code] || { label: 'Clear', icon: 'clear-day', bg: 'sunny', particle: 'sun' };

    // Update Background Gradient
    const overlay = document.getElementById('bg-overlay');
    if (overlay) {
        if (isNight) {
            overlay.style.background = 'var(--gradient-night)';
        } else {
            overlay.style.background = `var(--gradient-${wmo.bg})`;
        }
    }

    // Start Particle Effect
    startParticleAnimation(wmo.particle, isNight);

    // Render Location & Date
    document.getElementById('location-name').textContent = `${state.currentLocation.name}${state.currentLocation.country ? `, ${state.currentLocation.country}` : ''}`;
    
    const now = new Date();
    document.getElementById('date-display').textContent = now.toLocaleDateString('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });

    // Temperature formatting helper
    const formatTemp = (celsiusVal) => {
        if (state.unit === 'fahrenheit') {
            return Math.round((celsiusVal * 9/5) + 32);
        }
        return Math.round(celsiusVal);
    };

    const unitSymbol = state.unit === 'fahrenheit' ? '°F' : '°C';
    const speedUnit = state.unit === 'fahrenheit' ? 'mph' : 'km/h';

    // Hero Section
    document.getElementById('current-temp').textContent = formatTemp(current.temperature_2m);
    document.getElementById('unit-label').textContent = unitSymbol;
    document.getElementById('condition-text').textContent = wmo.label;
    
    const maxTemp = formatTemp(daily.temperature_2m_max[0]);
    const minTemp = formatTemp(daily.temperature_2m_min[0]);
    const feelsLike = formatTemp(current.apparent_temperature);

    document.getElementById('high-low-feels').innerHTML = `
        <span>H: <strong>${maxTemp}${unitSymbol}</strong></span>
        <span>L: <strong>${minTemp}${unitSymbol}</strong></span>
        <span>Feels like <strong>${feelsLike}${unitSymbol}</strong></span>
    `;

    // Hero Icon SVG
    document.getElementById('hero-icon-container').innerHTML = getAnimatedSVG(wmo.icon, isNight);

    // Favorite Button State
    updateFavButtonState();

    // Render Hourly Forecast (Next 24 Hours)
    renderHourlyForecast(hourly, formatTemp, unitSymbol);

    // Render Weekly Forecast (7 Days)
    renderWeeklyForecast(daily, formatTemp, unitSymbol);

    // Render Highlights Metrics
    renderMetrics(current, daily, speedUnit);

    // Render Sun/Moon Widget
    renderSunWidget(daily);
}

// Favorite Toggle
function updateFavButtonState() {
    const isFav = state.favorites.some(f => f.name.toLowerCase() === state.currentLocation.name.toLowerCase());
    const btn = document.getElementById('fav-btn');
    if (btn) {
        btn.classList.toggle('active', isFav);
        btn.innerHTML = isFav ? '★' : '☆';
    }
}

function toggleCurrentFavorite() {
    const index = state.favorites.findIndex(f => f.name.toLowerCase() === state.currentLocation.name.toLowerCase());
    if (index > -1) {
        state.favorites.splice(index, 1);
    } else {
        state.favorites.push({ ...state.currentLocation });
    }
    localStorage.setItem('atmos_favorites', JSON.stringify(state.favorites));
    updateFavButtonState();
    renderFavorites();
}

function renderFavorites() {
    if (!favoritesContainer) return;
    if (state.favorites.length === 0) {
        favoritesContainer.innerHTML = '<span style="color: var(--text-muted); font-size: 0.85rem;">No pinned cities yet</span>';
        return;
    }

    favoritesContainer.innerHTML = state.favorites.map((fav, i) => `
        <div class="favorite-chip" data-index="${i}">
            <span>${fav.name}</span>
            <span class="remove-fav" data-remove="${i}">&times;</span>
        </div>
    `).join('');

    favoritesContainer.querySelectorAll('.favorite-chip').forEach(chip => {
        chip.addEventListener('click', (e) => {
            if (e.target.classList.contains('remove-fav')) {
                e.stopPropagation();
                const removeIndex = parseInt(e.target.dataset.remove);
                state.favorites.splice(removeIndex, 1);
                localStorage.setItem('atmos_favorites', JSON.stringify(state.favorites));
                renderFavorites();
                updateFavButtonState();
                return;
            }
            const index = parseInt(chip.dataset.index);
            const fav = state.favorites[index];
            fetchWeatherData(fav.lat, fav.lon, fav.name, fav.country);
        });
    });
}

// Render 24-Hour Hourly Forecast
function renderHourlyForecast(hourly, formatTemp, unitSymbol) {
    const container = document.getElementById('hourly-container');
    if (!container) return;

    // Get current hour index
    const currentHourIndex = new Date().getHours();
    const hoursToDisplay = 24;

    let html = '';
    for (let i = currentHourIndex; i < currentHourIndex + hoursToDisplay; i++) {
        if (!hourly.time[i]) break;

        const date = new Date(hourly.time[i]);
        const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });
        const temp = formatTemp(hourly.temperature_2m[i]);
        const code = hourly.weather_code[i];
        const wmo = WMO_CODES[code] || { icon: 'clear-day' };
        const precipProb = hourly.precipitation_probability ? hourly.precipitation_probability[i] : 0;

        const isNow = i === currentHourIndex;

        html += `
            <div class="hourly-item ${isNow ? 'now' : ''}">
                <span class="hourly-time">${isNow ? 'Now' : timeStr}</span>
                <div class="hourly-icon">${getStaticSVG(wmo.icon)}</div>
                <span class="hourly-temp">${temp}${unitSymbol}</span>
                ${precipProb > 10 ? `<span class="hourly-precip">💧 ${precipProb}%</span>` : ''}
            </div>
        `;
    }

    container.innerHTML = html;
}

// Render 7-Day Weekly Forecast
function renderWeeklyForecast(daily, formatTemp, unitSymbol) {
    const container = document.getElementById('weekly-list');
    if (!container) return;

    // Find overall min and max for temperature bar rendering
    const allMin = Math.min(...daily.temperature_2m_min);
    const allMax = Math.max(...daily.temperature_2m_max);
    const range = allMax - allMin || 1;

    let html = '';
    for (let i = 0; i < daily.time.length; i++) {
        const date = new Date(daily.time[i] + 'T00:00:00');
        const dayName = i === 0 ? 'Today' : date.toLocaleDateString('en-US', { weekday: 'short' });
        const dateSub = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

        const min = formatTemp(daily.temperature_2m_min[i]);
        const max = formatTemp(daily.temperature_2m_max[i]);

        const rawMin = daily.temperature_2m_min[i];
        const rawMax = daily.temperature_2m_max[i];
        const leftPercent = ((rawMin - allMin) / range) * 100;
        const widthPercent = Math.max(15, ((rawMax - rawMin) / range) * 100);

        const code = daily.weather_code[i];
        const wmo = WMO_CODES[code] || { icon: 'clear-day' };

        html += `
            <div class="weekly-item">
                <div class="weekly-day">
                    <span>${dayName}</span>
                    <span class="sub">${dateSub}</span>
                </div>
                <div class="weekly-icon">${getStaticSVG(wmo.icon)}</div>
                <div class="weekly-temps">
                    <span class="min-temp">${min}°</span>
                    <div class="temp-bar-wrapper">
                        <div class="temp-bar-fill" style="left: ${leftPercent}%; width: ${widthPercent}%;"></div>
                    </div>
                    <span class="max-temp">${max}°</span>
                </div>
            </div>
        `;
    }

    container.innerHTML = html;
}

// Render Highlights Grid
function renderMetrics(current, daily, speedUnit) {
    // Wind Speed & Direction
    const windSpeed = state.unit === 'fahrenheit' ? Math.round(current.wind_speed_10m * 0.621371) : Math.round(current.wind_speed_10m);
    document.getElementById('wind-val').textContent = `${windSpeed} ${speedUnit}`;
    document.getElementById('wind-dir').textContent = `Direction: ${current.wind_direction_10m}°`;

    // Humidity
    const humidity = current.relative_humidity_2m;
    document.getElementById('humidity-val').textContent = `${humidity}%`;
    let humDesc = 'Comfortable';
    if (humidity > 70) humDesc = 'High Humidity';
    else if (humidity < 30) humDesc = 'Dry Air';
    document.getElementById('humidity-desc').textContent = humDesc;

    // UV Index
    const uv = current.uv_index !== undefined ? current.uv_index.toFixed(1) : (daily.uv_index_max[0] ? daily.uv_index_max[0].toFixed(1) : '0.0');
    document.getElementById('uv-val').textContent = uv;
    const uvPercent = Math.min(100, (parseFloat(uv) / 12) * 100);
    document.getElementById('uv-bar').style.width = `${uvPercent}%`;

    // Pressure
    const pressure = Math.round(current.surface_pressure);
    document.getElementById('pressure-val').textContent = `${pressure} hPa`;

    // Air Quality Gauge Calculation Mock/Estimate
    const aqi = Math.min(100, Math.round(humidity * 0.6 + 15));
    document.getElementById('aqi-val').textContent = aqi;
    document.getElementById('aqi-bar').style.width = `${aqi}%`;
}

// Render Sunrise / Sunset Widget
function renderSunWidget(daily) {
    if (!daily.sunrise || !daily.sunset) return;
    const sunriseDate = new Date(daily.sunrise[0]);
    const sunsetDate = new Date(daily.sunset[0]);

    document.getElementById('sunrise-val').textContent = sunriseDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
    document.getElementById('sunset-val').textContent = sunsetDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

// Helper: Animated SVGs for Weather Types
function getAnimatedSVG(type, isNight = false) {
    if (isNight && type === 'clear-day') {
        return `
            <svg class="weather-icon-animated" viewBox="0 0 100 100">
                <path d="M50,15 A35,35 0 1,0 85,50 A28,28 0 1,1 50,15 Z" fill="#38bdf8" filter="drop-shadow(0 0 12px rgba(56,189,248,0.6))"/>
            </svg>
        `;
    }

    switch (type) {
        case 'clear-day':
            return `
                <svg class="weather-icon-animated" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="22" fill="#fbbf24" filter="drop-shadow(0 0 15px rgba(251,191,36,0.8))"/>
                    <g stroke="#fbbf24" stroke-width="4" stroke-linecap="round">
                        <line x1="50" y1="12" x2="50" y2="4"/>
                        <line x1="50" y1="88" x2="50" y2="96"/>
                        <line x1="12" y1="50" x2="4" y2="50"/>
                        <line x1="88" y1="50" x2="96" y2="50"/>
                        <line x1="23" y1="23" x2="17" y2="17"/>
                        <line x1="77" y1="77" x2="83" y2="83"/>
                        <line x1="23" y1="77" x2="17" y2="83"/>
                        <line x1="77" y1="23" x2="83" y2="17"/>
                    </g>
                </svg>
            `;
        case 'rain':
            return `
                <svg class="weather-icon-animated" viewBox="0 0 100 100">
                    <path d="M30,55 Q20,55 20,42 Q20,30 35,30 Q40,20 55,20 Q70,20 75,32 Q85,32 85,45 Q85,55 75,55 Z" fill="#94a3b8"/>
                    <line x1="35" y1="65" x2="30" y2="78" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
                    <line x1="50" y1="65" x2="45" y2="78" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
                    <line x1="65" y1="65" x2="60" y2="78" stroke="#38bdf8" stroke-width="3" stroke-linecap="round"/>
                </svg>
            `;
        case 'snow':
            return `
                <svg class="weather-icon-animated" viewBox="0 0 100 100">
                    <path d="M30,50 Q20,50 20,38 Q20,26 35,26 Q40,16 55,16 Q70,16 75,28 Q85,28 85,41 Q85,50 75,50 Z" fill="#cbd5e1"/>
                    <circle cx="35" cy="65" r="3" fill="#ffffff"/>
                    <circle cx="50" cy="72" r="3" fill="#ffffff"/>
                    <circle cx="65" cy="65" r="3" fill="#ffffff"/>
                </svg>
            `;
        case 'thunderstorm':
            return `
                <svg class="weather-icon-animated" viewBox="0 0 100 100">
                    <path d="M30,50 Q20,50 20,38 Q20,26 35,26 Q40,16 55,16 Q70,16 75,28 Q85,28 85,41 Q85,50 75,50 Z" fill="#475569"/>
                    <polygon points="52,48 42,65 52,65 46,84 62,60 50,60" fill="#fbbf24" filter="drop-shadow(0 0 8px #fbbf24)"/>
                </svg>
            `;
        default: // cloudy / partly cloudy
            return `
                <svg class="weather-icon-animated" viewBox="0 0 100 100">
                    <circle cx="38" cy="38" r="16" fill="#fbbf24"/>
                    <path d="M30,62 Q20,62 20,50 Q20,38 35,38 Q40,28 55,28 Q70,28 75,40 Q85,40 85,52 Q85,62 75,62 Z" fill="#94a3b8"/>
                </svg>
            `;
    }
}

function getStaticSVG(type) {
    return getAnimatedSVG(type).replace('class="weather-icon-animated"', 'style="width:100%;height:100%;"');
}

// Overlay Toggle
function showLoading(show) {
    if (loadingOverlay) {
        loadingOverlay.classList.toggle('active', show);
    }
}
