import express from "express";
const router = express.Router();

/**
 * Calcolo probabilità semplice
 * Body: { favorable: Number, total: Number }
 */
router.post("/simple", (req, res) => {
  const { favorable, total } = req.body;
  if (!favorable || !total || total === 0) {
    return res.status(400).json({ error: "Parametri mancanti o non validi." });
  }
  const probability = favorable / total;
  res.json({ probability, detail: `P = ${favorable}/${total} = ${probability}` });
});

/**
 * Calcolo probabilità composta (AND)
 * Body: { pA: Number, pB: Number }
 */
router.post("/and", (req, res) => {
  const { pA, pB } = req.body;
  if (pA == null || pB == null) {
    return res.status(400).json({ error: "Parametri mancanti." });
  }
  const probability = pA * pB;
  res.json({ probability, detail: `P(A ∩ B) = P(A) * P(B) = ${pA} * ${pB} = ${probability}` });
});

/**
 * Calcolo probabilità composta (OR)
 * Body: { pA: Number, pB: Number }
 */
router.post("/or", (req, res) => {
  const { pA, pB } = req.body;
  if (pA == null || pB == null) {
    return res.status(400).json({ error: "Parametri mancanti." });
  }
  const probability = pA + pB - pA * pB;
  res.json({ probability, detail: `P(A ∪ B) = P(A) + P(B) - P(A)*P(B) = ${probability}` });
});

/**
 * Calcolo probabilità complementare
 * Body: { pA: Number }
 */
router.post("/complement", (req, res) => {
  const { pA } = req.body;
  if (pA == null) {
    return res.status(400).json({ error: "Parametro mancante." });
  }
  const probability = 1 - pA;
  res.json({ probability, detail: `P(A') = 1 - P(A) = ${probability}` });
});

export default router;