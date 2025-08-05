import path from "node:path";
import * as dotenv from "dotenv";
dotenv.config({ path: path.join("./src/config/.env.dev") });

import userController from "./modules/user/user.controller.js";
import authController from "./modules/auth/auth.controller.js";
import express from "express";
import connectDB from "./db/connection.db.js";
import { globalErrorHandling } from "./utils/response.js";
import cors from "cors";

const bootstrap = async () => {
  const app = express();
  const port = process.env.PORT || 5000;

  // CORS
  app.use(cors());

  // DB
  await connectDB();

  // CONVERT BUFFER DATA
  app.use(express.json());

  // APP ROUTING
  app.get("/", (req, res) => res.json({ message: "welcome to app" }));
  app.use("/auth", authController);
  app.use("/user", userController);
  app.all("{/*dummy}", (req, res) =>
    res.status(404).json({ message: "not found" })
  );
  app.use(globalErrorHandling);
  app.listen(port, () => console.log(`App running on ======= ${port}`));
};

export default bootstrap;
