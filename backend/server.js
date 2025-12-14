import express from "express";
import mongoose from "mongoose";
import cors from "cors";
import authRoutes from "./routes/authRoutes.js"
import dotenv from "dotenv";
dotenv.config();

const app = express();

// middleware
app.use(cors());
app.use(express.json());
// routes
app.use("/api/auth", authRoutes);

// mongoDb connect
// mongoose.connect(process.env.mongoDb_url, () => {
//   console.log("db connected")
// });

mongoose.connect(process.env.mongoDb_url)
  .then(() => console.log("database connected"))
  .catch(err => console.log(`mongodb connection error`, err));


  app.listen(5001, () => {
    console.log("server running on port 5001");
  })