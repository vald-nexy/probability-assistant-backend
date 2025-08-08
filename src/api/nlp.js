import express from "express";
import nlp from "compromise";

const router = express.Router();

/**
 * Estrae intenti: meteo o sport, con parametri (città, data, squadre)
 */
router.post("/parse", (req, res) => {
  const { query } = req.body;
  if (!query) return res.status(400).json({ error: "Serve 'query' nel body." });

  const doc = nlp(query.toLowerCase());

  // METEO
  if (doc.has("pioggia") || doc.has("tempo") || doc.has("meteo") || doc.has("precipitazione")) {
    const city = doc.places().out('text') || doc.match('#Noun').out('text').split(' ').pop();
    const date = doc.has("domani") ? addDays(1) : doc.has("oggi") ? addDays(0) : new Date().toISOString().slice(0, 10);
    return res.json({ intent: "weather", city, date, details: "Probabilità di pioggia" });
  }

  // SPORT
  if (doc.has("vincere") || doc.has("pareggio") || doc.has("partita") || doc.has("sconfitta")) {
    // cerca squadre (entità, ultimi due nomi propri/noun)
    let nouns = doc.nouns().out('array').filter(w => w.length > 2);
    let teams = nouns.slice(-2);
    // cerca data
    let date = null;
    if (doc.has("domani")) date = addDays(1);
    else if (doc.has("oggi")) date = addDays(0);
    // tipo evento
    let tipo = "all";
    if (doc.has("vincere")) tipo = "win";
    if (doc.has("pareggio")) tipo = "draw";
    if (doc.has("sconfitta")) tipo = "lose";
    return res.json({ intent: "sports", teams, date, tipo, details: "Probabilità evento sportivo" });
  }

  res.json({ intent: "unknown", details: "Non riconosciuto" });
});

function addDays(d) {
  const dt = new Date();
  dt.setDate(dt.getDate() + d);
  return dt.toISOString().slice(0, 10);
}

export default router;