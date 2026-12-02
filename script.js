const card = document.getElementById("card");
const cityInput = document.getElementById("city");
const empty = document.getElementById("empty");
const result = document.getElementById("result");
const place = document.getElementById("place");
const icon = document.getElementById("icon");
const temp = document.getElementById("temp");
const desc = document.getElementById("desc");
const details = document.getElementById("details");
const message = document.getElementById("message");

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

async function getWeather() {
  const city = cityInput.value.trim();

  if (city === "") {
    showMessage("Please type a city name.", true);
    return;
  }

  showMessage("Loading...", false);
  card.classList.add("loading");
  cityInput.readOnly = true;

  try {
    // API 1: city name → coordinates
    const geoResponse = await fetch("https://geocoding-api.open-meteo.com/v1/search?name=" + encodeURIComponent(city) + "&count=1");
    const geoData = await geoResponse.json();

    if (!geoData.results) {
      showMessage("City not found. Check the spelling.", true);
    } else {
      const cityData = geoData.results[0];

      // API 2: coordinates → weather (now also asking for is_day)
      const weatherResponse = await fetch("https://api.open-meteo.com/v1/forecast?latitude=" + cityData.latitude + "&longitude=" + cityData.longitude + "&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m,is_day");
      const weatherData = await weatherResponse.json();
      const current = weatherData.current;
      const isDay = current.is_day === 1;
      const weather = describeWeather(current.weather_code, isDay);

      place.textContent = cityData.name + ", " + cityData.country;
      icon.textContent = weather[0];
      temp.textContent = Math.round(current.temperature_2m) + "°C";
      desc.textContent = weather[1];
      details.textContent = "Feels like " + Math.round(current.apparent_temperature) + "°C · Wind " + Math.round(current.wind_speed_10m) + " km/h";

      // One class switches the whole sky between day and night
      document.body.classList.toggle("night", !isDay);

      empty.hidden = true;
      result.hidden = false;

      const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      showMessage("Updated at " + time, false);
    }
  } catch (error) {
    showMessage("Couldn't load the weather. Try again.", true);
  }

  card.classList.remove("loading");
  cityInput.readOnly = false;
}

cityInput.addEventListener("keydown", function (event) {
  if (event.key === "Enter") getWeather();
});
