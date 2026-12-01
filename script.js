const card = document.getElementById("card");
const btn = document.getElementById("btn");
const icon = document.getElementById("icon");
const temp = document.getElementById("temp");
const desc = document.getElementById("desc");
const details = document.getElementById("details");
const message = document.getElementById("message");

function describeWeather(code) {
  if (code === 0) return ["☀️", "Clear sky"];
  if (code <= 3) return ["⛅", "Partly cloudy"];
  if (code <= 48) return ["🌫️", "Foggy"];
  if (code <= 67) return ["🌧️", "Rain"];
  if (code <= 77) return ["❄️", "Snow"];
  if (code <= 82) return ["🌦️", "Showers"];
  return ["⛈️", "Thunderstorm"];
}

async function getWeather() {
  message.textContent = "Loading...";
  message.classList.remove("error");
  card.classList.add("loading");
  btn.disabled = true;

  try {
    const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=53.33&longitude=-6.25&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m");
    const data = await response.json();
    const current = data.current;
    const weather = describeWeather(current.weather_code);

    icon.textContent = weather[0];
    temp.textContent = Math.round(current.temperature_2m) + "°C";
    desc.textContent = weather[1];
    details.textContent = "Feels like " + Math.round(current.apparent_temperature) + "°C · Wind " + Math.round(current.wind_speed_10m) + " km/h";

    const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    message.textContent = "Updated at " + time;
  } catch (error) {
    message.textContent = "Couldn't load the weather. Try again.";
    message.classList.add("error");
  }

  card.classList.remove("loading");
  btn.disabled = false;
}

btn.addEventListener("click", getWeather);
getWeather();