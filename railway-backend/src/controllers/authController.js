import pool from "../db.js";
// import bcrypt from "bcrypt";
import bcrypt from "bcryptjs";

/**
 * POST /api/register
 * Body: { first_name, last_name, email, contact, gender, age, password }
 */
export async function registerUser(req, res) {
  try {
    const { first_name, last_name, email, contact, gender, age, password } = req.body;

    if (!first_name || !email || !password) {
      return res.status(400).json({ message: "First name, email, and password are required" });
    }

    // Check if email already exists
    const [existing] = await pool.query("SELECT id FROM customers WHERE email = ?", [email]);
    if (existing.length > 0) {
      return res.status(409).json({ message: "Email already registered" });
    }

    // Hash password
    const hashed = await bcrypt.hash(password, 10);

    // Insert new user
    const [result] = await pool.query(
      `INSERT INTO customers (first_name, last_name, email, contact, age, gender, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [first_name, last_name, email, contact, age || null, gender || null, hashed]
    );

    res.status(201).json({ message: "Registration successful", id: result.insertId });
  } catch (err) {
    console.error("registerUser error:", err);
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
}
