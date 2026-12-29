const dotenv = require("dotenv");
const { initializeDatabase, dbName } = require("./db");

dotenv.config();

async function testConnection() {
  let pool;

  try {
    pool = await initializeDatabase();
    await pool.query("SELECT 1");
    console.log(`MySQL connected successfully. Database '${dbName}' is ready.`);
  } catch (error) {
    console.error("MySQL connection failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (pool) {
      await pool.end();
    }
  }
}

testConnection();
