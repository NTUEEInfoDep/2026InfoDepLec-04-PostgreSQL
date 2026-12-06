import express from "express";
import { v4 as uuid } from "uuid";
import { getDatabasePool } from "../models/expense.js";

const getAllExpense = async (_, res) => {
  try {
    const { rows } = await getDatabasePool().query(
      `SELECT id, title, value, update_date AS "updateDate"
       FROM expenses`,
    );
    const expenses = rows.map((expense) => ({
      ...expense,
      value: Number(expense.value),
    }));
    return res.status(200).json(expenses);
  } catch (error) {
    console.error("Failed to load expenses:", error);
    return res.status(500).json({ error: "Failed to load expenses" });
  }
};

const createExpense = async (req, res) => {
  try {
    const { title, value } = req.body;
    const newExpense = {
      id: uuid(),
      title,
      value,
      updateDate: new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei" }),
    };

    await getDatabasePool().query(
      `INSERT INTO expenses (id, title, value, update_date)
       VALUES ($1, $2, $3, $4)`,
      [newExpense.id, newExpense.title, newExpense.value, newExpense.updateDate],
    );
    return res.status(201).json({ message: "OK" });
  } catch (error) {
    console.error("Failed to create expense:", error);
    return res.status(500).json({ error: "Failed to create expense" });
  }
};

const updateExpense = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, value } = req.body;
    const result = await getDatabasePool().query(
      `UPDATE expenses
       SET title = $1, value = $2, update_date = $3
       WHERE id = $4`,
      [
        title,
        value,
        new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei" }),
        id,
      ],
    );

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Expense not found" });
    }

    return res.status(200).json({ message: "Expense updated successfully" });
  } catch (error) {
    console.error("Failed to update expense:", error);
    return res.status(500).json({ error: "Failed to update expense" });
  }
};

const deleteExpense = async (req, res) => {
  try {
    const result = await getDatabasePool().query(
      "DELETE FROM expenses WHERE id = $1",
      [req.params.id],
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Expense not found" });
    }

    return res.status(200).json({ message: "Expense deleted successfully" });
  } catch (error) {
    console.error("Failed to delete expense:", error);
    return res.status(500).json({ error: "Failed to delete expense" });
  }
};

const router = express.Router();
router.get("/", getAllExpense);
router.post("/", createExpense);
router.put("/:id", updateExpense);
router.delete("/:id", deleteExpense);

export default router;
