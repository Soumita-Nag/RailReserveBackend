import express from "express";
import cors from "cors";
import dotenv from "dotenv";
dotenv.config();

import { listTrainServices, searchTrains } from "./controllers/trainController.js";
import { createBooking } from "./controllers/bookingController.js";
import { registerUser } from "./controllers/authController.js";  // ✅ new import

const app = express();
app.use(express.json());
app.use(cors({ origin: process.env.CORS_ORIGIN || "*" }));

// Health check
app.get("/", (req, res) => res.json({ ok: true }));

// Auth
app.post("/api/register", registerUser);  // ✅ new route

// Train services
app.get("/api/train-services", listTrainServices);

// Search trains
app.get("/api/search", searchTrains);

// Booking
app.post("/api/bookings", createBooking);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
