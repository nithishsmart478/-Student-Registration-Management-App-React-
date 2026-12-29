const express = require("express");
const dotenv = require("dotenv");
const { initializeDatabase } = require("./db");

dotenv.config();

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json());

let pool;

function validateStudent(input, isUpdate = false) {
  const allowedFields = ["name", "email", "age", "course"];
  const errors = [];
  const values = {};

  if (isUpdate && Object.keys(input).length === 0) {
    errors.push("At least one field is required for update");
  }

  for (const key of Object.keys(input)) {
    if (!allowedFields.includes(key)) {
      errors.push(`Unsupported field: ${key}`);
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(input, "name")) {
    if (typeof input.name !== "string" || input.name.trim().length < 2) {
      errors.push("name must be a string with at least 2 characters");
    } else {
      values.name = input.name.trim();
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(input, "email")) {
    if (typeof input.email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
      errors.push("email must be a valid email address");
    } else {
      values.email = input.email.trim().toLowerCase();
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(input, "age")) {
    if (!Number.isInteger(input.age) || input.age < 1 || input.age > 255) {
      errors.push("age must be an integer between 1 and 255");
    } else {
      values.age = input.age;
    }
  }

  if (!isUpdate || Object.prototype.hasOwnProperty.call(input, "course")) {
    if (typeof input.course !== "string" || input.course.trim().length < 2) {
      errors.push("course must be a string with at least 2 characters");
    } else {
      values.course = input.course.trim();
    }
  }

  return { errors, values };
}

function isDuplicateEmail(error) {
  return error && error.code === "ER_DUP_ENTRY";
}

app.get("/api/health", async (_request, response) => {
  try {
    await pool.query("SELECT 1");
    response.json({ status: "ok", database: "connected" });
  } catch (error) {
    response.status(503).json({ status: "error", database: "unavailable" });
  }
});

app.post("/api/students", async (request, response) => {
  const { errors, values } = validateStudent(request.body);

  if (errors.length > 0) {
    return response.status(400).json({ error: "Validation failed", details: errors });
  }

  try {
    const [result] = await pool.execute(
      "INSERT INTO students (name, email, age, course) VALUES (?, ?, ?, ?)",
      [values.name, values.email, values.age, values.course]
    );
    const [rows] = await pool.execute("SELECT * FROM students WHERE id = ?", [result.insertId]);
    return response.status(201).json(rows[0]);
  } catch (error) {
    if (isDuplicateEmail(error)) {
      return response.status(409).json({ error: "A student with this email already exists" });
    }
    throw error;
  }
});

app.get("/api/students", async (_request, response) => {
  const [rows] = await pool.query("SELECT * FROM students ORDER BY id");
  response.json(rows);
});

app.get("/api/students/:id", async (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return response.status(400).json({ error: "Student id must be a positive integer" });
  }

  const [rows] = await pool.execute("SELECT * FROM students WHERE id = ?", [id]);
  if (rows.length === 0) {
    return response.status(404).json({ error: "Student not found" });
  }
  response.json(rows[0]);
});

app.put("/api/students/:id", async (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return response.status(400).json({ error: "Student id must be a positive integer" });
  }

  const { errors, values } = validateStudent(request.body, true);
  if (errors.length > 0) {
    return response.status(400).json({ error: "Validation failed", details: errors });
  }

  const fields = Object.keys(values);
  const assignments = fields.map((field) => `${field} = ?`).join(", ");
  const parameters = [...fields.map((field) => values[field]), id];

  try {
    const [result] = await pool.execute(
      `UPDATE students SET ${assignments} WHERE id = ?`,
      parameters
    );
    if (result.affectedRows === 0) {
      return response.status(404).json({ error: "Student not found" });
    }
    const [rows] = await pool.execute("SELECT * FROM students WHERE id = ?", [id]);
    return response.json(rows[0]);
  } catch (error) {
    if (isDuplicateEmail(error)) {
      return response.status(409).json({ error: "A student with this email already exists" });
    }
    throw error;
  }
});

app.delete("/api/students/:id", async (request, response) => {
  const id = Number(request.params.id);
  if (!Number.isInteger(id) || id < 1) {
    return response.status(400).json({ error: "Student id must be a positive integer" });
  }

  const [result] = await pool.execute("DELETE FROM students WHERE id = ?", [id]);
  if (result.affectedRows === 0) {
    return response.status(404).json({ error: "Student not found" });
  }
  response.status(204).send();
});

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: "Internal server error" });
});

async function start() {
  try {
    pool = await initializeDatabase();
    app.listen(port, () => {
      console.log(`Student Management API listening on http://localhost:${port}`);
      console.log(`MySQL database ready: ${process.env.DB_NAME || "student_management"}`);
    });
  } catch (error) {
    console.error("Unable to start the API:", error.message);
    process.exit(1);
  }
}

start();
