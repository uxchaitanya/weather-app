const card = document.getElementById("card");
const cityInput = document.getElementById("city");
const suggestionsBox = document.getElementById("suggestions");
const empty = document.getElementById("empty");
const result = document.getElementById("result");
const place = document.getElementById("place");
const icon = document.getElementById("icon");
const temp = document.getElementById("temp");
const desc = document.getElementById("desc");
const details = document.getElementById("details");
const forecast = document.getElementById("forecast");
const message = document.getElementById("message");

let suggestions = [];   // the cities currently shown in the dropdown
let activeIndex = -1;   // which suggestion is highlighted (-1 = none)
let typingTimer;        // used to wait until the user pauses typing
let latestSearch = 0;   // ignores old answers that arrive late

// isDay is true during the day and false at night in the searched city
function describeWeather(code, isDay) {
  if (code === 0) return isDay ? ["☀️", "Clear sky"] : ["🌙", "Clear night"];
  if (code <= 3) return isDay ? ["⛅", "Partly cloudy"] : ["☁️", "Partly cloudy"];
  if (code <= 48) return ["🌫️", "Foggy"];
  if (code <= 67) return ["🌧️", "Rain"];
  if (code <= 77) return ["❄️", "Snow"];
  if (code <= 82) return ["🌦️", "Showers"];
  return ["⛈️", "Thunderstorm"];
}

function showMessage(text, isError) {
  message.textContent = text;
  message.classList.toggle("error", isError);
}

// "Paris, Île-de-France, France" — region is skipped if missing
function cityLabel(c) {
  return [c.name, c.admin1, c.country].filter(Boolean).join(", ");
}

/* ---------- Suggestions ---------- */

async function findCities(text, howMany) {
  const response = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(text) + "&count=" + howMany);
  const data = await response.json();
  return data.results || [];
}

function closeSuggestions() {
  suggestions = [];
  activeIndex = -1;
  suggestionsBox.hidden = true;
  suggestionsBox.innerHTML = "";
  cityInput.setAttribute("aria-expanded", "false");
}

function showSuggestions(list) {
  suggestions = list;
  activeIndex = -1;
  suggestionsBox.innerHTML = "";

  if (list.length === 0) {
    closeSuggestions();
    return;
  }

  // Loop: build one row for each city
  list.forEach(function (c, i) {
    const li = document.createElement("li");
    li.className = "suggestion";
    li.id = "suggestion-" + i;
    li.setAttribute("role", "option");
    li.textContent = c.name;
    const small = document.createElement("small");
    small.textContent = [c.admin1, c.country].filter(Boolean).join(", ");
    li.appendChild(small);
    // mousedown (not click) so it runs before the input loses focus
    li.addEventListener("mousedown", function (event) {
      event.preventDefault();
      chooseCity(c);
    });
    suggestionsBox.appendChild(li);
  });

  suggestionsBox.hidden = false;
  cityInput.setAttribute("aria-expanded", "true");
}

function highlight(index) {
  const rows = suggestionsBox.querySelectorAll(".suggestion");
  rows.forEach(function (row, i) {
    row.classList.toggle("active", i === index);
  });
  activeIndex = index;
  if (index >= 0) {
    cityInput.setAttribute("aria-activedescendant", "suggestion-" + index);
  } else {
    cityInput.removeAttribute("aria-activedescendant");
  }
}

function chooseCity(c) {
  cityInput.value = c.name;
  closeSuggestions();
  loadWeather(c);
}

// Runs on every key typed, but waits 300ms after the last one before searching
cityInput.addEventListener("input", function () {
  clearTimeout(typingTimer);
  const text = cityInput.value.trim();

  if (text.length < 2) {
    closeSuggestions();
    return;
  }

  typingTimer = setTimeout(async function () {
    const searchNumber = ++latestSearch;
    try {
      const list = await findCities(text, 5);
      if (searchNumber === latestSearch) showSuggestions(list);
    } catch (error) {
      closeSuggestions();
    }
  }, 300);
});

cityInput.addEventListener("keydown", function (event) {
  const open = !suggestionsBox.hidden;

  if (event.key === "ArrowDown" && open) {
    event.preventDefault();
    highlight((activeIndex + 1) % suggestions.length);
  } else if (event.key === "ArrowUp" && open) {
    event.preventDefault();
    highlight(activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1);
  } else if (event.key === "Escape") {
    closeSuggestions();
  } else if (event.key === "Enter") {
    event.preventDefault();
    if (open && activeIndex >= 0) {
      chooseCity(suggestions[activeIndex]);
    } else {
      searchTypedCity();
    }
  }
});

cityInput.addEventListener("blur", closeSuggestions);

/* ---------- Weather ---------- */

// Enter pressed without picking a suggestion: use the first match
async function searchTypedCity() {
  const text = cityInput.value.trim();
  clearTimeout(typingTimer);
  latestSearch++;
  closeSuggestions();

  if (text === "") {
    showMessage("Please type a city name.", true);
    return;
  }

  try {
    const list = await findCities(text, 1);
    if (list.length === 0) {
      showMessage("City not found. Check the spelling.", true);
      return;
    }
    loadWeather(list[0]);
  } catch (error) {
    showMessage("Couldn't load the weather. Try again.", true);
  }
}

async function loadWeather(cityData) {
  showMessage("Loading...", false);
  card.classList.add("loading");
  cityInput.readOnly = true;

  try {
    const weatherResponse = await fetch(
      "https://api.open-meteo.com/v1/forecast?latitude=" + cityData.latitude +
      "&longitude=" + cityData.longitude +
      "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day" +
      "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
      "&timezone=auto&forecast_days=7"
    );
    const weatherData = await weatherResponse.json();
    const current = weatherData.current;
    const daily = weatherData.daily;
    const isDay = current.is_day === 1;
    const weather = describeWeather(current.weather_code, isDay);

    place.textContent = cityLabel(cityData);
    icon.textContent = weather[0];
    temp.textContent = Math.round(current.temperature_2m) + "°C";
    desc.textContent = weather[1];
    details.textContent =
      "H " + Math.round(daily.temperature_2m_max[0]) + "° · L " + Math.round(daily.temperature_2m_min[0]) + "°" +
      " · Feels like " + Math.round(current.apparent_temperature) + "°C" +
      " · Wind " + Math.round(current.wind_speed_10m) + " km/h";

    showForecast(daily);
    document.body.classList.toggle("night", !isDay);

    empty.hidden = true;
    result.hidden = false;

    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    showMessage("Updated at " + time, false);
  } catch (error) {
    showMessage("Couldn't load the weather. Try again.", true);
  }

  card.classList.remove("loading");
  cityInput.readOnly = false;
}

// Loop: build one tile for each of the next 6 days (index 0 is today, so start at 1)
function showForecast(daily) {
  forecast.innerHTML = "";

  for (let i = 1; i < daily.time.length; i++) {
    // daily.time[i] looks like "2026-12-03"; adding T12:00 avoids timezone slips
    const date = new Date(daily.time[i] + "T12:00:00");
    const dayName = date.toLocaleDateString([], { weekday: "short" });
    const dayWeather = describeWeather(daily.weather_code[i], true);

    const li = document.createElement("li");
    li.className = "day";
    li.innerHTML =
      '<p class="day-name"></p>' +
      '<p class="day-icon" aria-hidden="true"></p>' +
      '<p class="day-high"></p>' +
      '<p class="day-low"></p>';
    li.querySelector(".day-name").textContent = dayName;
    li.querySelector(".day-icon").textContent = dayWeather[0];
    li.querySelector(".day-high").textContent = Math.round(daily.temperature_2m_max[i]) + "°";
    li.querySelector(".day-low").textContent = Math.round(daily.temperature_2m_min[i]) + "°";
    li.setAttribute("aria-label", dayName + ": " + dayWeather[1] + ", high " +
      Math.round(daily.temperature_2m_max[i]) + "°, low " + Math.round(daily.temperature_2m_min[i]) + "°");

    forecast.appendChild(li);
  }
}
