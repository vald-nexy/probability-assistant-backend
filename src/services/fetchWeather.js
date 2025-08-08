import axios from "axios";

/**
 * Recupera e analizza dati meteo da Open-Meteo (gratuito, senza chiave)
 * Fornisce risposta articolata come un meteorologo
 */
export default async function fetchWeather(city, date) {
  // Geocoding gratuito
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=it`;
  const geoResp = await axios.get(geoUrl);
  if (!geoResp.data.results || !geoResp.data.results[0]) return null;
  const { latitude, longitude, name } = geoResp.data.results[0];

  // Chiamata meteo avanzata
  const meteoUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&start_date=${date}&end_date=${date}&hourly=precipitation_probability,temperature_2m,pressure_msl,cloudcover,relative_humidity_2m,windspeed_10m,winddirection_10m,pm10,pm2_5&timezone=Europe/Rome`;
  const meteoResp = await axios.get(meteoUrl);
  const hourly = meteoResp.data.hourly;
  if (!hourly || !hourly.precipitation_probability) return null;

  // Medie giornaliere principali parametri
  const avg = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;
  const probPioggia = Math.round(avg(hourly.precipitation_probability));
  const temp = Math.round(avg(hourly.temperature_2m));
  const pressione = Math.round(avg(hourly.pressure_msl));
  const umidita = Math.round(avg(hourly.relative_humidity_2m));
  const nuvole = Math.round(avg(hourly.cloudcover));
  const vento = Math.round(avg(hourly.windspeed_10m));
  const ventoDir = hourly.winddirection_10m ? Math.round(avg(hourly.winddirection_10m)) : null;
  const pm10 = hourly.pm10 ? Math.round(avg(hourly.pm10)) : null;
  const pm2_5 = hourly.pm2_5 ? Math.round(avg(hourly.pm2_5)) : null;

  // Analisi meteo testuale
  let analysis = `Probabilità di pioggia: ${probPioggia}%`;
  if (probPioggia > 60) analysis += ` – Pioggia molto probabile`;
  else if (probPioggia > 30) analysis += ` – Possibili rovesci`;
  else analysis += ` – Pioggia poco probabile`;

  analysis += `\nParametri principali:\n`;
  analysis += `• Temperatura media: ${temp}°C\n• Umidità: ${umidita}%\n• Copertura nuvolosa: ${nuvole}%\n• Pressione: ${pressione} hPa\n• Vento: ${vento} km/h`;
  if (ventoDir) analysis += ` da ${windDirectionText(ventoDir)}`;
  if (pm10 || pm2_5) analysis += `\n• Inquinamento (PM10): ${pm10 ?? "n/d"}, (PM2.5): ${pm2_5 ?? "n/d"}`;
  analysis += `\nConclusione:`;
  if (probPioggia > 60 || (umidita > 80 && nuvole > 60)) analysis += ` Condizioni favorevoli a precipitazioni.`;
  else if (probPioggia > 30) analysis += ` Possibili piogge sparse.`;
  else analysis += ` Bassa probabilità di pioggia.`;

  return {
    probability: probPioggia,
    city: name,
    date,
    provider: "Open-Meteo",
    analysis,
    details: {
      temp,
      pressione,
      umidita,
      nuvole,
      vento,
      ventoDir,
      pm10,
      pm2_5
    }
  };
}

// Restituisce direzione vento in testo (grezzo)
function windDirectionText(deg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SO", "O", "NO"];
  const i = Math.round((deg % 360) / 45) % 8;
  return dirs[i];
}