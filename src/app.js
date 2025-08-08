import express from "express";
import cors from "cors";
import probabilityRoutes from "./api/probability.js";
import nlpRoutes from "./api/nlp.js";
import dataRoutes from "./api/data.js";

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.use("/api/probability", probabilityRoutes);
app.use("/api/nlp", nlpRoutes);
app.use("/api/data", dataRoutes);

app.get("/", (req, res) => {
  res.send("Probability Assistant Backend - API online!");
});

app.listen(PORT, () => {
  console.log(`Backend avviato su http://localhost:${PORT}`);
});