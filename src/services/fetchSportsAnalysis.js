import axios from "axios";

/**
 * Analizza probabilità evento sportivo (calcio): forma squadre, infortuni, scontri diretti, location, meteo
 * Usa TheSportsDB (free, senza chiave) per risultati e statistiche di base
 */
export default async function fetchSportsAnalysis(homeTeam, awayTeam, date) {
  // 1. Ricerca ID squadre
  const searchTeam = async (name) => {
    const res = await axios.get(`https://www.thesportsdb.com/api/v1/json/3/searchteams.php?t=${encodeURIComponent(name)}`);
    return res.data.teams && res.data.teams[0] ? res.data.teams[0] : null;
  };
  const home = await searchTeam(homeTeam);
  const away = await searchTeam(awayTeam);
  if (!home || !away) return null;

  // 2. Ultime 5 partite per forma recente
  const lastMatches = async (teamId) => {
    const res = await axios.get(`https://www.thesportsdb.com/api/v1/json/3/eventslast.php?id=${teamId}`);
    return res.data.results ? res.data.results : [];
  };
  const homeLast = await lastMatches(home.idTeam);
  const awayLast = await lastMatches(away.idTeam);

  // Forma: punti (vittoria=3, pareggio=1, sconfitta=0)
  const calcPoints = m => m.strResult === "Win" ? 3 : m.strResult === "Draw" ? 1 : 0;
  const homeForm = homeLast.slice(0, 5).map(m => calcPoints(parseResult(homeTeam, m))).reduce((a, b) => a + b, 0);
  const awayForm = awayLast.slice(0, 5).map(m => calcPoints(parseResult(awayTeam, m))).reduce((a, b) => a + b, 0);

  // 3. Scontri diretti ultimi 5
  const h2hRes = await axios.get(`https://www.thesportsdb.com/api/v1/json/3/searchevents.php?e=${encodeURIComponent(homeTeam + " vs " + awayTeam)}`);
  const h2h = h2hRes.data.event ? h2hRes.data.event.slice(0, 5) : [];

  // 4. Giocatori indisponibili (NB: TheSportsDB fornisce rosa ma non sempre infortuni attuali, si può migliorare con altre API)
  const squadHome = await axios.get(`https://www.thesportsdb.com/api/v1/json/3/lookup_all_players.php?id=${home.idTeam}`);
  const squadAway = await axios.get(`https://www.thesportsdb.com/api/v1/json/3/lookup_all_players.php?id=${away.idTeam}`);
  // NB: infortuni reali non sempre disponibili senza API pro

  // 5. Location
  const location = home.strStadiumLocation || home.strCountry;

  // 6. Meteo partita (opzionale, se data e location disponibili)
  let meteoMatch = null;
  if (date && location) {
    try {
      meteoMatch = await import("./fetchWeather.js").then(fn => fn.default(location, date));
    } catch {} // ignora se fallisce
  }

  // 7. Calcolo grezzo probabilità, pesando: forma, location, scontri diretti
  // (esempio: home 50% + forma diff/20% + h2h diff/20% + meteo 10%)
  let pHome = 40 + (homeForm - awayForm) * 4 + h2hWin(homeTeam, h2h) * 2;
  let pAway = 30 + (awayForm - homeForm) * 4 + h2hWin(awayTeam, h2h) * 2;
  let pDraw = 100 - pHome - pAway;
  // aggiusta se meteo avverso penalizza squadra tecnica (semplificato)
  if (meteoMatch && meteoMatch.probability > 60) {
    pHome -= 2; pAway -= 2; pDraw += 4;
  }
  // normalizza
  const sum = pHome + pDraw + pAway;
  pHome = Math.round((pHome / sum) * 100);
  pAway = Math.round((pAway / sum) * 100);
  pDraw = 100 - pHome - pAway;

  // 8. Analisi testuale
  let analysis = `Probabilità vittoria ${homeTeam}: ${pHome}%, pareggio: ${pDraw}%, vittoria ${awayTeam}: ${pAway}%\n`;
  analysis += `• Forma ultime 5: ${homeTeam} (${homeForm} punti), ${awayTeam} (${awayForm} punti)\n`;
  analysis += `• Scontri diretti: ${homeTeam} (${h2hWin(homeTeam, h2h)}), ${awayTeam} (${h2hWin(awayTeam, h2h)})\n`;
  analysis += `• Location: ${location}\n`;
  if (meteoMatch) analysis += `• Meteo previsto: ${meteoMatch.analysis}\n`;
  analysis += `• (NB: Infortuni non sempre disponibili, analisi migliorabile con API PRO)\n`;

  return {
    probability: { homeWin: pHome, draw: pDraw, awayWin: pAway },
    analysis,
    details: {
      homeForm,
      awayForm,
      h2h,
      meteoMatch,
      homePlayers: squadHome.data.player ? squadHome.data.player.length : 0,
      awayPlayers: squadAway.data.player ? squadAway.data.player.length : 0
    }
  };
}

// Aiuta a capire se la squadra ha vinto/pareggiato/perso (semplificato)
function parseResult(team, m) {
  const home = m.strHomeTeam === team;
  if (Number(m.intHomeScore) > Number(m.intAwayScore)) return { strResult: home ? "Win" : "Lose" };
  if (Number(m.intHomeScore) < Number(m.intAwayScore)) return { strResult: home ? "Lose" : "Win" };
  return { strResult: "Draw" };
}

// Conta vittorie in scontri diretti
function h2hWin(team, h2h) {
  return h2h.filter(m => {
    if (m.strHomeTeam === team && Number(m.intHomeScore) > Number(m.intAwayScore)) return true;
    if (m.strAwayTeam === team && Number(m.intAwayScore) > Number(m.intHomeScore)) return true;
    return false;
  }).length;
}