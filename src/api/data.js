import express from "express";
import fetchWeather from "../services/fetchWeather.js";
import fetchSportsAnalysis from "../services/fetchSportsAnalysis.js";

const router = express.Router();

// METEO
router.get("/weather", async (req, res) => {
  const { city, date } = req.query;
  if (!city || !date) return res.status(400).json({ error: "Servono 'city' e 'date' come parametri." });
  try {
    const result = await fetchWeather(city, date);
    if (!result) return res.status(404).json({ error: "Non trovato." });
    res.json(result);
  } catch {
    res.status(500).json({ error: "Errore nel recupero meteo." });
  }
});

// SPORT
router.get("/sports", async (req, res) => {
  const { home, away, date } = req.query;
  if (!home || !away) return res.status(400).json({ error: "Servono 'home' e 'away' come parametri." });
  try {
    const result = await fetchSportsAnalysis(home, away, date);
    if (!result) return res.status(404).json({ error: "Non trovato." });
    res.json(result);
  } catch (e) {
    res.status(500).json({ error: "Errore nel recupero dati sportivi." });
  }
});

export default router;