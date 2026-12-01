const btn = document.getElementById("btn");
const temp = document.getElementById("temp");

async function getWeather() {
  const response = await fetch("https://api.open-meteo.com/v1/forecast?latitude=53.33306&longitude=-6.24889&current=temperature_2m");
  const data = await response.json();
  temp.textContent = data.current.temperature_2m + "°C";
}

btn.addEventListener("click", getWeather);