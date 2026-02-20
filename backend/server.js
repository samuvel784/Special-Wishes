import dotenv from "dotenv";
dotenv.config();
import express from "express";
import cashfreeWebhook from "./routes/cashfreeWebhook.js";
import cors from "cors";
import paymentRoutes from "./routes/payment.js";


const app = express();

/* ✅ CORS MUST BE BEFORE ROUTES */
app.use(cors({
  origin: "http://localhost:8080",
}));

app.use(express.json());

app.use("/api/payment", paymentRoutes);
app.use("/api", cashfreeWebhook);

app.get("/", (req, res) => {
  res.send("Backend running");
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Backend running on ${PORT}`);
});





