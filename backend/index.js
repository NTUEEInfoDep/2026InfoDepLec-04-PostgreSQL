import express from "express";
import bodyParser from "body-parser";
import cors from "cors";
import dotenv from "dotenv";
import expensesRouter from "./routes/api.js";
import { connectToDatabase } from "./models/expense.js";

dotenv.config();

const app = express();
const port = process.env.PORT || 8000;

app.use(bodyParser.json());
app.use(cors());

app.use("/expense", expensesRouter);

// http://localhost:8000/api Test route
app.route("/api")
  .get((_, res) => { return res.status(200).send({ message: "Hello World!" }); })
  .post((_, res) => { return res.status(200).send({ message: "Post data received!" }); });

app.post("/api/users", (_, res) => {
  res.status(200).send("POST HTTP method on users resource");
});

app.put("/api/users/:userId", (req, res) => {
  res.status(200).send(
    `PUT HTTP method on users/${req.params.userId} resource`,
  );
});

async function startServer() {
  try {
    await connectToDatabase();
    app.listen(port, () => {
      console.log(`Server listening at http://localhost:${port}`);
    });
  } catch (error) {
    console.error("Failed to connect to PostgreSQL:", error);
    process.exitCode = 1;
  }
}

startServer();