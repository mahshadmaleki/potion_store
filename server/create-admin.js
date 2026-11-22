
require("dotenv").config();

const bcrypt = require("bcryptjs");
const { Pool } = require("pg");
const readline = require("readline");

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

function question(text) {
  return new Promise((resolve) => {
    rl.question(text, resolve);
  });
}

async function main() {
  try {
    console.log("\n--- ساخت مدیر اصلی فروشگاه پشن ---\n");

    const username = (await question("نام کاربری مدیر: ")).trim();

    const fullName =
      (await question("نام و نام خانوادگی مدیر: ")).trim() ||
      "مدیر اصلی";

    const password = await question("رمز عبور مدیر: ");
    const confirmPassword = await question("تکرار رمز عبور: ");

    if (!username || !password) {
      throw new Error("نام کاربری و رمز عبور الزامی هستند.");
    }

    if (password.length < 8) {
      throw new Error("رمز عبور باید حداقل ۸ کاراکتر باشد.");
    }

    if (password !== confirmPassword) {
      throw new Error("رمزهای عبور با یکدیگر مطابقت ندارند.");
    }

    const existingAdmin = await pool.query(
      `SELECT id FROM admin_users WHERE role = 'super_admin' LIMIT 1`
    );

    if (existingAdmin.rowCount > 0) {
      throw new Error(
        "مدیر اصلی قبلاً ساخته شده است. مدیر اصلی جدید ایجاد نشد."
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO admin_users
       (username, password_hash, full_name, role, is_active)
       VALUES ($1, $2, $3, 'super_admin', TRUE)`,
      [username, passwordHash, fullName]
    );

    console.log("\nمدیر اصلی با موفقیت ساخته شد.");
    console.log("نام کاربری:", username);
    console.log("نقش: super_admin");
  } catch (error) {
    console.error("\nخطا:", error.message);
  } finally {
    rl.close();
    await pool.end();
  }
}

main();
