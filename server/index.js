const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const express = require("express");
const cors = require("cors");
const { Pool } = require("pg");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const fsp = require("fs/promises");
const rateLimit = require("express-rate-limit");

const fileTypeFromBuffer = async (buffer) => {
  const { fileTypeFromBuffer } = await import("file-type");
  return fileTypeFromBuffer(buffer);
};

require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;



app.use("/uploads", express.static(path.join(__dirname, "uploads")));


const uploadDir = path.join(__dirname, "uploads");

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },

  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (!allowedMimeTypes.includes(file.mimetype)) {
      return cb(new Error("فقط تصاویر JPG، PNG، WEBP و GIF مجاز هستند."));
    }

    cb(null, true);
  },
});


// بررسی واقعی محتوای تصاویر آپلودشده
const validateUploadedImages = async (req, res, next) => {
  const files = [
    ...(req.file ? [req.file] : []),
    ...(req.files || []),
  ];

  if (files.length === 0) {
    return next();
  }

  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/gif",
  ];

  try {
    for (const file of files) {
      const buffer = await fsp.readFile(file.path);
      const detectedType = await fileTypeFromBuffer(buffer);

      if (
        !detectedType ||
        !allowedTypes.includes(detectedType.mime) ||
        detectedType.mime !== file.mimetype
      ) {
        await Promise.all(
          files.map((uploadedFile) =>
            fsp.unlink(uploadedFile.path).catch(() => {})
          )
        );

        return res.status(400).json({
          success: false,
          message: "فرمت واقعی تصویر معتبر نیست.",
        });
      }
    }

    next();
  } catch (error) {
    await Promise.all(
      files.map((file) => fsp.unlink(file.path).catch(() => {}))
    );

    next(error);
  }
};


app.use(
  cors({
    origin: "http://localhost:5173",
  })
);

// دریافت JSON و فرم‌های معمولی
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// محدودیت درخواست دریافت کد پیامکی
const otpRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "تعداد درخواست کد بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});

// محدودیت درخواست تأیید کد پیامکی
const otpVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "تعداد تلاش برای تأیید کد بیش از حد مجاز است. لطفاً بعداً تلاش کنید.",
  },
});

// محدودیت درخواست کد بر اساس شماره موبایل
async function checkOtpPhoneLimit(phone) {
  const result = await pool.query(
    `INSERT INTO otp_request_limits
       (phone, window_started_at, request_count, updated_at)
     VALUES ($1, NOW(), 1, NOW())
     ON CONFLICT (phone)
     DO UPDATE SET
       window_started_at = CASE
         WHEN otp_request_limits.window_started_at
              <= NOW() - INTERVAL '15 minutes'
         THEN NOW()
         ELSE otp_request_limits.window_started_at
       END,
       request_count = CASE
         WHEN otp_request_limits.window_started_at
              <= NOW() - INTERVAL '15 minutes'
         THEN 1
         ELSE otp_request_limits.request_count + 1
       END,
       updated_at = NOW()
     RETURNING request_count`,
    [phone]
  );

  return result.rows[0].request_count <= 3;
}


// محدودیت تلاش برای ورود مدیر
const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "تعداد تلاش برای ورود بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});


// محدودیت ثبت سفارش برای هر کاربر
const orderCreationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,

  // سهمیه مستقل برای هر حساب کاربری
keyGenerator: (req) => {
  console.log("ORDER LIMIT USER:", req.user?.id);
  return `user:${req.user.id}`;
},
  message: {
    success: false,
    message: "تعداد ثبت سفارش بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});


// محدودیت شروع پرداخت برای هر کاربر
const paymentRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,

  // سهمیه مستقل برای هر حساب کاربری
  keyGenerator: (req) => `user:${req.user.id}`,

  message: {
    success: false,
    message: "تعداد درخواست پرداخت بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});

// محدودیت بررسی کد تخفیف برای هر IP
const couponValidationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,

  message: {
    success: false,
    message: "تعداد درخواست بررسی کد تخفیف بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});

// محدودیت تغییر رمز عبور برای هر مدیر
const adminPasswordChangeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,

  // سهمیه مستقل برای هر مدیر
  keyGenerator: (req) => `admin:${req.user.id}`,

  message: {
    success: false,
    message: "تعداد درخواست تغییر رمز عبور بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});

// محدودیت آپلود تصاویر برای هر مدیر
const adminImageUploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,

  // سهمیه مشترک برای تمام مسیرهای آپلود هر مدیر
  keyGenerator: (req) => `admin:${req.user.id}`,

  message: {
    success: false,
    message: "تعداد درخواست‌های آپلود تصویر بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});

// محدودیت عملیات نوشتنی پنل مدیریت
const adminWriteLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,

  // سهمیه مستقل برای هر مدیر
  keyGenerator: (req) => `admin:${req.user.id}`,

  message: {
    success: false,
    message: "تعداد درخواست‌های مدیریتی بیش از حد مجاز است. لطفاً ۱۵ دقیقه دیگر تلاش کنید.",
  },
});

// محدودیت عمومی برای تمام درخواست‌های API
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "تعداد درخواست‌های شما بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.",
  },
});

// اعمال محدودیت عمومی روی تمام مسیرهای API
app.use("/api", apiLimiter);

// جلوگیری از undefined بودن req.body
app.use((req, res, next) => {
  if (req.body === undefined) {
    req.body = {};
  }
  next();
});

const pool = new Pool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 5432),
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
});

// ========================================
// ابزارهای کمکی
// ========================================

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0;
}

function parseInteger(value) {
  if (
    (typeof value !== "number" && typeof value !== "string") ||
    String(value).trim() === ""
  ) {
    return null;
  }

  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}



function normalizeProductData(body = {}) {
  const price = parseInteger(body.price);
  const stock = parseInteger(body.stock ?? 0);

  if (
    typeof body.name !== "string" ||
    !body.name.trim() ||
    price === null ||
    price < 0 ||
    stock === null ||
    stock < 0 ||
    typeof (body.description ?? "") !== "string" ||
    !Array.isArray(body.images ?? [])
  ) {
    return null;
  }

  const images = body.images ?? [];

  if (!images.every((image) => typeof image === "string")) {
    return null;
  }

  let category = body.category ?? null;

  if (category !== null) {
    if (typeof category !== "string" || !category.trim()) {
      return null;
    }

    category = category.trim();
  }

  let subcategoryId = null;

  if (
    body.subcategory_id !== undefined &&
    body.subcategory_id !== null &&
    body.subcategory_id !== ""
  ) {
    if (!validId(body.subcategory_id)) {
      return null;
    }

    subcategoryId = Number(body.subcategory_id);
  }

  const variants = body.variants ?? [];

  if (!Array.isArray(variants)) {
    return null;
  }

  const normalizedVariants = [];
  const combinations = new Set();
  const variantIds = new Set();

  for (const variant of variants) {
    if (
      !variant ||
      typeof variant.color !== "string" ||
      !variant.color.trim() ||
      typeof variant.size !== "string" ||
      !variant.size.trim()
    ) {
      return null;
    }

    const variantStock = parseInteger(variant.stock);

    if (variantStock === null || variantStock < 0) {
      return null;
    }

    const combination =
      `${variant.color.trim().toLowerCase()}-${variant.size.trim().toLowerCase()}`;

    if (combinations.has(combination)) {
      return null;
    }

    combinations.add(combination);

    let variantId;

    if (
      variant.id !== undefined &&
      variant.id !== null &&
      variant.id !== ""
    ) {
      if (!validId(variant.id)) {
        return null;
      }

      variantId = Number(variant.id);

      if (variantIds.has(variantId)) {
        return null;
      }

      variantIds.add(variantId);
    }

    normalizedVariants.push({
      ...(variantId !== undefined ? { id: variantId } : {}),
      color: variant.color.trim(),
      size: variant.size.trim(),
      stock: variantStock,
    });
  }

  return {
    name: body.name.trim(),
    description: body.description ?? "",
    price,
    category,
    subcategoryId,
    stock: normalizedVariants.length
      ? normalizedVariants.reduce((sum, variant) => sum + variant.stock, 0)
      : stock,
    images,
    variants: normalizedVariants,
  };
}


function validSlug(slug) {
  return (
    typeof slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug.trim())
  );
}

function normalizeCategoryData(body = {}) {
  const name =
    typeof body.name === "string" ? body.name.trim() : "";

  const slug =
    typeof body.slug === "string"
      ? body.slug.trim().toLowerCase()
      : "";

  const description =
    typeof body.description === "string"
      ? body.description.trim()
      : "";

  const image_url =
    typeof body.image_url === "string"
      ? body.image_url.trim() || null
      : null;

  if (
    !name ||
    !validSlug(slug)
  ) {
    return null;
  }

  return {
    name,
    slug,
    description,
    image_url,
  };
}

function normalizeSubcategoryData(body = {}) {
  const {
    name,
    slug,
    category_id,
  } = body;

  if (
    typeof name !== "string" ||
    !name.trim() ||
    !validSlug(slug) ||
    !validId(category_id)
  ) {
    return null;
  }

  return {
    name: name.trim(),
    slug: slug.trim(),
    category_id: Number(category_id),
  };
}

// بررسی دسته و زیردسته محصول
async function validateProductRelations(categorySlug, subcategoryId) {
  let category = null;
  let subcategory = null;

  if (categorySlug) {
    const categoryResult = await pool.query(
      `SELECT id, slug
       FROM categories
       WHERE slug = $1 AND is_active = TRUE`,
      [categorySlug]
    );

    if (categoryResult.rowCount === 0) {
      return {
        valid: false,
        message: "دسته‌بندی انتخاب‌شده وجود ندارد یا غیرفعال است",
      };
    }

    category = categoryResult.rows[0];
  }

  if (subcategoryId !== null) {
    const subResult = await pool.query(
      `SELECT id, category_id
       FROM subcategories
       WHERE id = $1 AND is_active = TRUE`,
      [subcategoryId]
    );

    if (subResult.rowCount === 0) {
      return {
        valid: false,
        message: "زیردسته انتخاب‌شده وجود ندارد یا غیرفعال است",
      };
    }

    subcategory = subResult.rows[0];

    if (category && category.id !== subcategory.category_id) {
      return {
        valid: false,
        message: "زیردسته انتخاب‌شده متعلق به این دسته‌بندی نیست",
      };
    }

    if (!category) {
      const categoryResult = await pool.query(
        `SELECT slug
         FROM categories
         WHERE id = $1 AND is_active = TRUE`,
        [subcategory.category_id]
      );

      if (categoryResult.rowCount === 0) {
        return {
          valid: false,
          message: "دسته‌بندی مربوط به زیردسته فعال نیست",
        };
      }

      category = categoryResult.rows[0];
    }
  }

  return {
    valid: true,
    categorySlug: category?.slug ?? null,
  };
}

function handleDatabaseError(error, res, defaultMessage) {
  if (error.code === "23505") {
    return res.status(409).json({
      success: false,
      message: "این slug یا مقدار تکراری قبلاً ثبت شده است",
    });
  }

  if (error.code === "23503") {
    return res.status(400).json({
      success: false,
      message: "ارتباط با رکورد انتخاب‌شده معتبر نیست",
    });
  }

  console.error(defaultMessage, error);

  return res.status(500).json({
    success: false,
    message: defaultMessage,
  });
}

// ========================================
// بررسی سلامت سرور و دیتابیس
// ========================================

app.get("/api/health", async (req, res) => {
  try {
    await pool.query("SELECT 1");

    res.status(200).json({
      success: true,
      message: "Server and database are running",
    });
  } catch (error) {
    console.error("Health check error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed",
    });
  }
});

// ========================================
// احراز هویت
// ========================================
function createToken(user, sessionId) {
  return jwt.sign(
    {
      id: user.id,
      role: user.role,
      sid: sessionId,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: "7d",
    }
  );
}



// بررسی توکن، نشست و فعال بودن حساب کاربر
async function authenticateToken(req, res, next) {
  const authHeader = req.headers.authorization;

  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "توکن احراز هویت ارسال نشده است",
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // توکن‌های قدیمی که شناسه نشست ندارند پذیرفته نمی‌شوند
    if (!decoded.sid || typeof decoded.sid !== "string") {
      return res.status(401).json({
        success: false,
        message: "نشست معتبر نیست؛ لطفاً دوباره وارد شوید",
      });
    }

    // بررسی فعال بودن نشست در دیتابیس
    const sessionResult = await pool.query(
      `SELECT id
       FROM user_sessions
       WHERE session_id = $1
         AND user_id = $2
         AND revoked_at IS NULL
         AND expires_at > NOW()
       LIMIT 1`,
      [decoded.sid, decoded.id]
    );

    if (sessionResult.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "نشست شما منقضی یا باطل شده است؛ لطفاً دوباره وارد شوید",
      });
    }

    // دریافت آخرین وضعیت حساب از دیتابیس
    const userResult = await pool.query(
      `SELECT id, role, is_active
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [decoded.id]
    );

    if (userResult.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "حساب کاربری پیدا نشد",
      });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "حساب کاربری شما غیرفعال شده است",
      });
    }

    // اطلاعات معتبر کاربر
    req.user = {
      ...decoded,
      id: user.id,
      role: user.role,
    };

    next();
  } catch (error) {
    console.error("Authentication error:", error);

    return res.status(401).json({
      success: false,
      message: "توکن نامعتبر یا منقضی شده است",
    });
  }
}




// بررسی معتبر بودن توکن مدیر، نشست و فعال بودن حساب
async function authenticateAdminToken(req, res, next) {
  const authHeader = req.headers.authorization;

  const token =
    authHeader && authHeader.startsWith("Bearer ")
      ? authHeader.split(" ")[1]
      : null;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: "توکن مدیریت ارسال نشده است",
    });
  }

  if (!process.env.ADMIN_JWT_SECRET) {
    return res.status(500).json({
      success: false,
      message: "کلید امنیتی مدیریت تنظیم نشده است",
    });
  }

  let decoded;

  try {
    decoded = jwt.verify(token, process.env.ADMIN_JWT_SECRET);

    if (
      decoded.tokenType !== "admin" ||
      !["super_admin", "admin", "inventory_manager"].includes(decoded.role) ||
      !decoded.sessionId
    ) {
      return res.status(403).json({
        success: false,
        message: "توکن مدیریت معتبر نیست",
      });
    }
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "توکن مدیریت نامعتبر یا منقضی شده است",
    });
  }

  try {
    // بررسی وضعیت مدیر
    const adminResult = await pool.query(
      `SELECT id, role, is_active
       FROM admin_users
       WHERE id = $1
       LIMIT 1`,
      [decoded.id]
    );

    if (
      adminResult.rowCount === 0 ||
      !adminResult.rows[0].is_active
    ) {
      return res.status(403).json({
        success: false,
        message: "حساب مدیریتی شما غیرفعال است",
      });
    }

    const admin = adminResult.rows[0];

    // بررسی معتبر بودن نشست مدیر
    const sessionResult = await pool.query(
      `SELECT id
       FROM admin_sessions
       WHERE id = $1
         AND admin_id = $2
         AND revoked_at IS NULL
         AND expires_at > NOW()
       LIMIT 1`,
      [decoded.sessionId, admin.id]
    );

    if (sessionResult.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "نشست مدیریت معتبر نیست یا پایان یافته است",
      });
    }

    // استفاده از نقش فعلی دیتابیس
    req.user = {
      ...decoded,
      role: admin.role,
    };

    // ثبت فعالیت مدیر
    res.once("finish", () => {
      pool.query(
        `INSERT INTO admin_activity_logs
          (admin_id, action, method, endpoint, status_code, ip_address, user_agent, details)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          admin.id,
          `${req.method} ${req.path}`.slice(0, 100),
          req.method,
          req.path,
          res.statusCode,
          req.ip || null,
          req.get("user-agent") || null,
          JSON.stringify({ source: "authenticateAdminToken" }),
        ]
      ).catch((error) => {
        console.error("خطا در ثبت تاریخچه فعالیت مدیر:", error);
      });
    });

    return next();

  } catch (error) {
    console.error("خطا در بررسی حساب مدیر:", error);

    return res.status(500).json({
      success: false,
      message: "خطا در بررسی اعتبار حساب مدیریت",
    });
  }
}



// بررسی اینکه کاربر یکی از مدیران سیستم است
function requireAdmin(req, res, next) {
  if (
    !req.user ||
    req.user.tokenType !== "admin" ||
    !["super_admin", "admin", "inventory_manager"].includes(req.user.role)
  ) {
    return res.status(403).json({
      success: false,
      message: "شما اجازه دسترسی به این بخش را ندارید",
    });
  }

  next();
}



// بررسی دسترسی اختصاصی هر مدیر
function requirePermission(permissionKey) {
  return async (req, res, next) => {
    try {
      if (!req.user || req.user.tokenType !== "admin") {
        return res.status(403).json({
          success: false,
          message: "دسترسی غیرمجاز است",
        });
      }

      // مدیر اصلی همیشه تمام دسترسی‌ها را دارد
      if (req.user.role === "super_admin") {
        return next();
      }

      const result = await pool.query(
        `SELECT 1
         FROM admin_user_permissions aup
         INNER JOIN admin_permissions ap
           ON ap.id = aup.permission_id
         WHERE aup.admin_id = $1
           AND ap.permission_key = $2
         LIMIT 1`,
        [req.user.id, permissionKey]
      );

      if (result.rowCount === 0) {
        return res.status(403).json({
          success: false,
          message: "شما مجوز انجام این عملیات را ندارید",
          requiredPermission: permissionKey,
        });
      }

      next();
    } catch (error) {
      console.error("خطا در بررسی دسترسی مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در بررسی سطح دسترسی",
      });
    }
  };
}



app.post("/api/admin/login", adminLoginLimiter, async (req, res) => {
  try {
    const { username, password } = req.body;
    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "نام کاربری و رمز عبور الزامی هستند",
      });
    }

    if (!process.env.ADMIN_JWT_SECRET) {
      return res.status(500).json({
        success: false,
        message: "کلید امنیتی مدیریت تنظیم نشده است",
      });
    }

    const result = await pool.query(
      `SELECT id, username, password_hash, full_name, role
       FROM admin_users
       WHERE username = $1 AND is_active = TRUE
       LIMIT 1`,
      [username.trim()]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "نام کاربری یا رمز عبور اشتباه است",
      });
    }

    const admin = result.rows[0];

    const passwordIsValid = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordIsValid) {
      return res.status(401).json({
        success: false,
        message: "نام کاربری یا رمز عبور اشتباه است",
      });
    }



    
    // ساخت شناسه اختصاصی نشست مدیر
const sessionId = crypto.randomUUID();

// ثبت نشست در دیتابیس
await pool.query(
  `INSERT INTO admin_sessions (
    id,
    admin_id,
    expires_at
  )
  VALUES ($1, $2, NOW() + INTERVAL '8 hours')`,
  [sessionId, admin.id]
);

// صدور توکن متصل به نشست
const token = jwt.sign(
  {
    id: admin.id,
    role: admin.role,
    tokenType: "admin",
    sessionId: sessionId,
  },
  process.env.ADMIN_JWT_SECRET,
  { expiresIn: "8h" }
);

    await pool.query(
      `UPDATE admin_users
       SET last_login = NOW(),
           updated_at = NOW()
       WHERE id = $1`,
      [admin.id]
    );

    return res.json({
      success: true,
      message: "ورود مدیر با موفقیت انجام شد",
      token,
      admin: {
        id: admin.id,
        username: admin.username,
        fullName: admin.full_name,
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("خطا در ورود مدیر:", error);

    return res.status(500).json({
      success: false,
      message: "خطا در ورود به پنل مدیریت",
    });
  }
});




// ========================================
// خروج مدیر
// POST /api/admin/logout
// ========================================

app.post(
  "/api/admin/logout",
  authenticateAdminToken,
  async (req, res) => {
    try {
      await pool.query(
        `UPDATE admin_sessions
         SET revoked_at = NOW()
         WHERE id = $1
           AND admin_id = $2
           AND revoked_at IS NULL`,
        [req.user.sessionId, req.user.id]
      );

      return res.status(200).json({
        success: true,
        message: "خروج از حساب مدیریت با موفقیت انجام شد",
      });
    } catch (error) {
      console.error("خطا در خروج مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در خروج از حساب مدیریت",
      });
    }
  }
);


// ========================================
// اعتبارسنجی نشست مدیر
// GET /api/admin/session
// ========================================

app.get(
  "/api/admin/session",
  authenticateAdminToken,
  (req, res) => {
    return res.status(200).json({
      success: true,
      valid: true,
      admin: {
        id: req.user.id,
        role: req.user.role,
      },
    });
  }
);

// ========================================
// دریافت اطلاعات حساب مدیر واردشده
// GET /api/admin/me
// ========================================

app.get("/api/admin/me", authenticateAdminToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        username,
        full_name,
        role,
        is_active,
        last_login,
        created_at
       FROM admin_users
       WHERE id = $1
       LIMIT 1`,
      [req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "حساب مدیر پیدا نشد",
      });
    }

    return res.json({
      success: true,
      admin: result.rows[0],
    });

  } catch (error) {
    console.error("خطا در دریافت اطلاعات مدیر:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت اطلاعات حساب مدیر با خطا مواجه شد",
    });
  }
});


app.get("/api/admin/me/permissions", authenticateAdminToken, async (req, res) => {
    try {
      const adminResult = await pool.query(
        `SELECT id, username, full_name, role
         FROM admin_users
         WHERE id = $1
         LIMIT 1`,
        [req.user.id]
      );

      if (adminResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "حساب مدیر پیدا نشد",
        });
      }

      const admin = adminResult.rows[0];

      const permissionsResult = await pool.query(
        `SELECT ap.id, ap.permission_key, ap.title, ap.section
         FROM admin_user_permissions aup
         JOIN admin_permissions ap
           ON ap.id = aup.permission_id
         WHERE aup.admin_id = $1
         ORDER BY ap.id`,
        [req.user.id]
      );

      return res.json({
        success: true,
        role: admin.role,
        permissions:
          admin.role === "super_admin"
            ? "all"
            : permissionsResult.rows,
      });
    } catch (error) {
      console.error("خطا در دریافت دسترسی‌های شخصی مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "دریافت دسترسی‌ها با خطا مواجه شد",
      });
    }
  }
);


app.put("/api/admin/me", authenticateAdminToken, async (req, res) => {
  try {
    const { fullName } = req.body;

    if (!fullName || !fullName.trim()) {
      return res.status(400).json({
        success: false,
        message: "نام و نام خانوادگی را وارد کنید",
      });
    }

    const result = await pool.query(
      `UPDATE admin_users
       SET full_name = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, username, full_name, role, is_active, last_login`,
      [fullName.trim(), req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "حساب مدیر پیدا نشد",
      });
    }

    return res.json({
      success: true,
      message: "اطلاعات حساب با موفقیت ویرایش شد",
      admin: result.rows[0],
    });
  } catch (error) {
    console.error("خطا در ویرایش حساب مدیر:", error);
    return res.status(500).json({
      success: false,
      message: "ویرایش اطلاعات با خطا مواجه شد",
    });
  }
});


app.put(
  "/api/admin/me/password",
  authenticateAdminToken, adminPasswordChangeLimiter,
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({
          success: false,
          message: "رمز فعلی و رمز جدید را وارد کنید",
        });
      }

      if (newPassword.length < 8) {
        return res.status(400).json({
          success: false,
          message: "رمز جدید باید حداقل ۸ کاراکتر باشد",
        });
      }

      const result = await pool.query(
        `SELECT password_hash
         FROM admin_users
         WHERE id = $1
         LIMIT 1`,
        [req.user.id]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "حساب مدیر پیدا نشد",
        });
      }

      const isValid = await bcrypt.compare(
        currentPassword,
        result.rows[0].password_hash
      );

      if (!isValid) {
        return res.status(400).json({
          success: false,
          message: "رمز عبور فعلی اشتباه است",
        });
      }

      const newPasswordHash = await bcrypt.hash(newPassword, 12);

      await pool.query(
        `UPDATE admin_users
         SET password_hash = $1, updated_at = NOW()
         WHERE id = $2`,
        [newPasswordHash, req.user.id]
      );

      return res.json({
        success: true,
        message: "رمز عبور با موفقیت تغییر کرد",
      });
    } catch (error) {
      console.error("خطا در تغییر رمز مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "تغییر رمز عبور با خطا مواجه شد",
      });
    }
  }
);


// ========================================
// ثبت‌نام کاربر
// POST /api/auth/register
// ========================================

// ========================================
// ثبت‌نام با کد تأیید پیامکی
// ========================================

function hashOtp(code) {
  return crypto
    .createHash("sha256")
    .update(code)
    .digest("hex");
}

// درخواست کد آزمایشی
app.post("/api/auth/register/request-otp", otpRequestLimiter, async (req, res) => {
  try {
    const { first_name, last_name, phone } = req.body || {};

    const firstName =
      typeof first_name === "string" ? first_name.trim() : "";

    const lastName =
      typeof last_name === "string" ? last_name.trim() : "";

    const normalizedPhone =
      typeof phone === "string" ? phone.trim() : "";

    if (!firstName || !lastName) {
      return res.status(400).json({
        success: false,
        message: "نام و نام خانوادگی را وارد کنید",
      });
    }

    if (!/^09\d{9}$/.test(normalizedPhone)) {
      return res.status(400).json({
        success: false,
        message: "شماره موبایل معتبر نیست",
      });
    }

    const existingUser = await pool.query(
      `SELECT id FROM users WHERE phone = $1 LIMIT 1`,
      [normalizedPhone]
    );

    if (existingUser.rowCount > 0) {
      return res.status(409).json({
        success: false,
        message: "این شماره موبایل قبلاً ثبت شده است",
      });
    }

    // بررسی محدودیت درخواست کد برای این شماره
const allowed = await checkOtpPhoneLimit(normalizedPhone);

if (!allowed) {
  return res.status(429).json({
    success: false,
    message: "برای این شماره بیش از ۳ بار در ۱۵ دقیقه درخواست کد ثبت شده است. لطفاً بعداً تلاش کنید.",
  });
}


    // حذف درخواست‌های قبلی و منقضی‌شده این شماره
    await pool.query(
      `DELETE FROM registration_otps
       WHERE phone = $1`,
      [normalizedPhone]
    );

    const code = String(crypto.randomInt(100000, 1000000));
    const verificationId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO registration_otps
       (id, first_name, last_name, phone, code_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '5 minutes')`,
      [
        verificationId,
        firstName,
        lastName,
        normalizedPhone,
        hashOtp(code),
      ]
    );

    const response = {
      success: true,
      message: "کد تأیید با موفقیت ساخته شد",
      verificationId,
    };

    // فقط برای تست در محیط توسعه
    if (process.env.NODE_ENV !== "production") {
      response.testCode = code;
    }

    return res.status(200).json(response);
  } catch (error) {
    console.error("Request OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "ساخت کد تأیید با خطا مواجه شد",
    });
  }
});




// بررسی کد و ایجاد حساب کاربری
app.post("/api/auth/register/verify-otp", otpVerifyLimiter, async (req, res) => {
  let client;

  // دریافت اطلاعات از فرانت‌اند
  const { verificationId, code } = req.body || {};

  try {
    if (
      typeof verificationId !== "string" ||
      typeof code !== "string" ||
      !/^\d{6}$/.test(code)
    ) {
      return res.status(400).json({
        success: false,
        message: "کد تأیید معتبر نیست",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");

    const otpResult = await client.query(
      `SELECT *
       FROM registration_otps
       WHERE id = $1
       FOR UPDATE`,
      [verificationId]
    );

    if (otpResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "درخواست تأیید پیدا نشد؛ دوباره ثبت‌نام کنید",
      });
    }

    const otp = otpResult.rows[0];

    if (
      otp.verified_at ||
      new Date(otp.expires_at) < new Date()
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "کد تأیید منقضی شده است",
      });
    }

    if (otp.attempts >= 5) {
      await client.query("ROLLBACK");

      return res.status(429).json({
        success: false,
        message: "تعداد تلاش‌ها بیش از حد مجاز است",
      });
    }

    if (hashOtp(code) !== otp.code_hash) {
      await client.query(
        `UPDATE registration_otps
         SET attempts = attempts + 1
         WHERE id = $1`,
        [verificationId]
      );

      await client.query("COMMIT");

      return res.status(400).json({
        success: false,
        message: "کد واردشده اشتباه است",
      });
    }

    const existingUser = await client.query(
      `SELECT id
       FROM users
       WHERE phone = $1
       LIMIT 1`,
      [otp.phone]
    );

    if (existingUser.rowCount > 0) {
      await client.query("ROLLBACK");

      return res.status(409).json({
        success: false,
        message: "این شماره موبایل قبلاً ثبت شده است",
      });
    }

    const userResult = await client.query(
      `INSERT INTO users
       (first_name, last_name, phone)
       VALUES ($1, $2, $3)
       RETURNING
         id,
         first_name,
         last_name,
         phone,
         email,
         role,
         is_active,
         created_at`,
      [otp.first_name, otp.last_name, otp.phone]
    );

    const user = userResult.rows[0];

    // ایجاد نشست اختصاصی برای کاربر جدید
    const sessionId = require("crypto").randomUUID();

    await client.query(
      `INSERT INTO user_sessions
       (user_id, session_id, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [user.id, sessionId]
    );

    await client.query(
      `DELETE FROM registration_otps
       WHERE id = $1`,
      [verificationId]
    );

    await client.query("COMMIT");

    // ساخت توکن متصل به نشست
    const token = createToken(user, sessionId);

    return res.status(201).json({
      success: true,
      message: "ثبت‌نام و ورود با موفقیت انجام شد",
      token,
      user,
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "این شماره موبایل قبلاً ثبت شده است",
      });
    }

    console.error("Verify OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "بررسی کد تأیید با خطا مواجه شد",
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});


 // ========================================
 // ورود با کد تأیید پیامکی
 // ========================================

// درخواست کد ورود
app.post("/api/auth/login/request-otp", otpRequestLimiter, async (req, res) => {
  try {
    const phone =
      typeof req.body?.phone === "string"
        ? req.body.phone.trim()
        : "";

    if (!/^09\d{9}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "شماره موبایل معتبر نیست",
      });
    }

    const userResult = await pool.query(
      `SELECT id, first_name, last_name, phone, is_active
       FROM users
       WHERE phone = $1
       LIMIT 1`,
      [phone]
    );

    if (userResult.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "حسابی با این شماره پیدا نشد؛ ابتدا ثبت‌نام کنید",
      });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "حساب کاربری شما غیرفعال است",
      });
    }


    // بررسی محدودیت درخواست کد برای این شماره
const allowed = await checkOtpPhoneLimit(phone);

if (!allowed) {
  return res.status(429).json({
    success: false,
    message: "برای این شماره بیش از ۳ بار در ۱۵ دقیقه درخواست کد ثبت شده است. لطفاً بعداً تلاش کنید.",
  });
}


    // حذف کدهای قبلی این شماره
    await pool.query(
      `DELETE FROM registration_otps WHERE phone = $1`,
      [phone]
    );

    const code = String(crypto.randomInt(100000, 1000000));
    const verificationId = crypto.randomUUID();

    await pool.query(
      `INSERT INTO registration_otps
       (id, first_name, last_name, phone, code_hash, expires_at)
       VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '5 minutes')`,
      [
        verificationId,
        user.first_name,
        user.last_name,
        phone,
        hashOtp(code),
      ]
    );

    const response = {
      success: true,
      message: "کد ورود با موفقیت ساخته شد",
      verificationId,
    };

    if (process.env.NODE_ENV !== "production") {
      response.testCode = code;
    }

    return res.status(200).json(response);

  } catch (error) {
    console.error("Login request OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "ساخت کد ورود با خطا مواجه شد",
    });
  }
});



// تأیید کد ورود
app.post("/api/auth/login/verify-otp", otpVerifyLimiter, async (req, res) => {
  let client;

  const { verificationId, code } = req.body || {};

  try {
    if (
      typeof verificationId !== "string" ||
      typeof code !== "string" ||
      !/^\d{6}$/.test(code)
    ) {
      return res.status(400).json({
        success: false,
        message: "کد تأیید معتبر نیست",
      });
    }

    client = await pool.connect();

    await client.query("BEGIN");

    const otpResult = await client.query(
      `SELECT *
       FROM registration_otps
       WHERE id = $1
       FOR UPDATE`,
      [verificationId]
    );

    if (otpResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "درخواست تأیید پیدا نشد؛ دوباره کد ورود بگیر",
      });
    }

    const otp = otpResult.rows[0];

    if (
      otp.verified_at ||
      new Date(otp.expires_at) < new Date()
    ) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "کد تأیید منقضی شده است",
      });
    }

    if (otp.attempts >= 5) {
      await client.query("ROLLBACK");

      return res.status(429).json({
        success: false,
        message: "تعداد تلاش‌ها بیش از حد مجاز است",
      });
    }

    if (hashOtp(code) !== otp.code_hash) {
      await client.query(
        `UPDATE registration_otps
         SET attempts = attempts + 1
         WHERE id = $1`,
        [verificationId]
      );

      await client.query("COMMIT");

      return res.status(400).json({
        success: false,
        message: "کد واردشده اشتباه است",
      });
    }

    const userResult = await client.query(
      `SELECT
        id,
        first_name,
        last_name,
        phone,
        email,
        role,
        is_active,
        created_at
       FROM users
       WHERE phone = $1
       LIMIT 1`,
      [otp.phone]
    );

    if (userResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "حساب کاربری پیدا نشد",
      });
    }

    const user = userResult.rows[0];

    if (!user.is_active) {
      await client.query("ROLLBACK");

      return res.status(403).json({
        success: false,
        message: "حساب کاربری شما غیرفعال است",
      });
    }

    // ایجاد نشست اختصاصی برای این ورود
    const sessionId = require("crypto").randomUUID();

    await client.query(
      `INSERT INTO user_sessions
       (user_id, session_id, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days')`,
      [user.id, sessionId]
    );

    await client.query(
      `DELETE FROM registration_otps
       WHERE id = $1`,
      [verificationId]
    );

    await client.query("COMMIT");

    // ساخت توکن متصل به نشست
    const token = createToken(user, sessionId);

    return res.status(200).json({
      success: true,
      message: "ورود با موفقیت انجام شد",
      token,
      user,
    });

  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Login verify OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "بررسی کد ورود با خطا مواجه شد",
    });

  } finally {
    if (client) {
      client.release();
    }
  }
});


// ========================================
// دریافت اطلاعات کاربر واردشده
// GET /api/auth/me
// ========================================

app.get("/api/auth/me", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        first_name,
        last_name,
        phone,
        email,
        role,
        is_active,
        created_at
       FROM users
       WHERE id = $1
       LIMIT 1`,
      [req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "کاربر پیدا نشد",
      });
    }

    const user = result.rows[0];

    if (!user.is_active) {
      return res.status(403).json({
        success: false,
        message: "حساب کاربری شما غیرفعال شده است",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت اطلاعات کاربر با خطا مواجه شد",
    });
  }
});

// ========================================
// خروج کاربر
// POST /api/auth/logout
// ========================================

// خروج کاربر و باطل کردن نشست فعلی
app.post("/api/auth/logout", authenticateToken, async (req, res) => {
  try {
    const sessionId = req.user.sid;

    if (!sessionId) {
      return res.status(401).json({
        success: false,
        message: "نشست معتبر نیست؛ لطفاً دوباره وارد شوید",
      });
    }

    const result = await pool.query(
      `UPDATE user_sessions
       SET revoked_at = NOW()
       WHERE session_id = $1
         AND user_id = $2
         AND revoked_at IS NULL
       RETURNING id`,
      [sessionId, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(401).json({
        success: false,
        message: "این نشست قبلاً باطل شده است",
      });
    }

    return res.status(200).json({
      success: true,
      message: "با موفقیت از حساب کاربری خارج شدید",
    });

  } catch (error) {
    console.error("User logout error:", error);

    return res.status(500).json({
      success: false,
      message: "خروج از حساب با خطا مواجه شد",
    });
  }
});





// ========================================
// محاسبه تخفیف معتبر محصول
// ========================================

const productDiscountJoin = `
  LEFT JOIN LATERAL (
    SELECT
  selected.discount_type,
  selected.discount_value,
  selected.discounted_price,
  selected.campaign_id
    FROM (
      -- اولویت اول: تخفیف اختصاصی جشنواره
      SELECT
        cpd.discount_type,
        cpd.discount_value,
        cpd.campaign_id,
        CASE
          WHEN cpd.discount_type = 'percent'
     AND cpd.discount_value > 0
     AND cpd.discount_value <= 100 THEN
            GREATEST(
              0,
              p.price - (p.price * cpd.discount_value / 100)
            )
          WHEN cpd.discount_type = 'fixed'
     AND cpd.discount_value > 0 THEN
            GREATEST(0, p.price - cpd.discount_value)
        END AS discounted_price,
        1 AS priority,
        dc.created_at
      FROM campaign_product_discounts cpd
      JOIN discount_campaigns dc
        ON dc.id = cpd.campaign_id
      WHERE cpd.product_id = p.id
  AND dc.is_active = TRUE
  AND (dc.starts_at IS NULL OR dc.starts_at <= NOW())
  AND (dc.ends_at IS NULL OR dc.ends_at >= NOW())
  AND (
    (
      cpd.discount_type = 'percent'
      AND cpd.discount_value > 0
      AND cpd.discount_value <= 100
    )
    OR
    (
      cpd.discount_type = 'fixed'
      AND cpd.discount_value > 0
    )
  )

UNION ALL
      -- اولویت دوم: تخفیف عادی محصول
      SELECT
        pd.discount_type,
        pd.discount_value,
        NULL::INTEGER AS campaign_id,
        CASE
          WHEN pd.discount_type = 'percent' THEN
            GREATEST(
              0,
              p.price - (p.price * pd.discount_value / 100)
            )
          WHEN pd.discount_type = 'fixed' THEN
            GREATEST(0, p.price - pd.discount_value)
        END AS discounted_price,
        2 AS priority,
        pd.created_at
      FROM product_discounts pd
      LEFT JOIN discount_campaigns dc
        ON dc.id = pd.campaign_id
      WHERE pd.product_id = p.id
        AND pd.is_active = TRUE
        AND (pd.starts_at IS NULL OR pd.starts_at <= NOW())
        AND (pd.ends_at IS NULL OR pd.ends_at >= NOW())
        AND (
          pd.campaign_id IS NULL
          OR (
            dc.id IS NOT NULL
            AND dc.is_active = TRUE
            AND (dc.starts_at IS NULL OR dc.starts_at <= NOW())
            AND (dc.ends_at IS NULL OR dc.ends_at >= NOW())
          )
        )
    ) selected
    ORDER BY
      selected.priority ASC,
      selected.created_at DESC
    LIMIT 1
  ) pd ON TRUE
`;


// دریافت تنظیمات بخش‌های محصولات صفحه اصلی
app.get("/api/homepage/product-sections", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT section_key, is_active, title, product_limit, view_all_link
      FROM homepage_product_sections
      ORDER BY id ASC
    `);

    res.json({
      success: true,
      sections: result.rows,
    });
  } catch (error) {
    console.error("Homepage product sections error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت تنظیمات بخش‌های محصولات",
    });
  }
});

// دریافت تنظیمات بخش‌های محصولات در پنل مدیریت
app.get(
  "/api/admin/homepage/product-sections",
  authenticateAdminToken,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT section_key, is_active, title, product_limit, view_all_link
        FROM homepage_product_sections
        ORDER BY id ASC
      `);

      res.json({
        success: true,
        sections: result.rows,
      });
    } catch (error) {
      console.error("Admin homepage product sections error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در دریافت تنظیمات بخش‌های محصولات",
      });
    }
  }
);

// ذخیره تنظیمات یک بخش محصولات
app.put(
  "/api/admin/homepage/product-sections/:sectionKey",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { sectionKey } = req.params;
      const { is_active, title, product_limit, view_all_link } = req.body;

      if (!["latest", "bestsellers"].includes(sectionKey)) {
        return res.status(400).json({
          success: false,
          message: "شناسه بخش معتبر نیست",
        });
      }

      if (typeof is_active !== "boolean") {
        return res.status(400).json({
          success: false,
          message: "وضعیت نمایش بخش معتبر نیست",
        });
      }

      if (
        typeof title !== "string" ||
        !title.trim() ||
        title.trim().length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: "عنوان بخش معتبر نیست",
        });
      }

      const limit = Number(product_limit);

      if (!Number.isInteger(limit) || limit < 1 || limit > 50) {
        return res.status(400).json({
          success: false,
          message: "تعداد محصولات باید بین ۱ تا ۵۰ باشد",
        });
      }

      if (
        typeof view_all_link !== "string" ||
        !view_all_link.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "لینک مشاهده همه معتبر نیست",
        });
      }

      const result = await pool.query(
        `
          UPDATE homepage_product_sections
          SET
            is_active = $1,
            title = $2,
            product_limit = $3,
            view_all_link = $4,
            updated_at = NOW()
          WHERE section_key = $5
          RETURNING section_key, is_active, title, product_limit, view_all_link
        `,
        [
          is_active,
          title.trim(),
          limit,
          view_all_link.trim(),
          sectionKey,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "تنظیمات این بخش پیدا نشد",
        });
      }

      res.json({
        success: true,
        section: result.rows[0],
      });
    } catch (error) {
      console.error("Update homepage product section error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره تنظیمات بخش محصولات",
      });
    }
  }
);


// ================= HOMEPAGE BENEFITS =================

// دریافت عمومی تنظیمات و مزیت‌های فعال
app.get("/api/homepage/benefits", async (req, res) => {
  try {
    const settingsResult = await pool.query(`
      SELECT is_active, eyebrow, title
      FROM homepage_benefits_settings
      ORDER BY id ASC
      LIMIT 1
    `);

    const benefitsResult = await pool.query(`
      SELECT id, title, description, icon, sort_order, is_active
      FROM homepage_benefits
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, id ASC
    `);

    res.json({
      success: true,
      settings: settingsResult.rows[0] || null,
      benefits: benefitsResult.rows,
    });
  } catch (error) {
    console.error("Get homepage benefits error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت مزیت‌های صفحه اصلی",
    });
  }
});


// دریافت تنظیمات مدیریت، شامل موارد غیرفعال
app.get(
  "/api/admin/homepage/benefits",
  authenticateAdminToken,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const settingsResult = await pool.query(`
        SELECT * FROM homepage_benefits_settings
        ORDER BY id ASC
        LIMIT 1
      `);

      const benefitsResult = await pool.query(`
        SELECT *
        FROM homepage_benefits
        ORDER BY sort_order ASC, id ASC
      `);

      res.json({
        success: true,
        settings: settingsResult.rows[0] || null,
        benefits: benefitsResult.rows,
      });
    } catch (error) {
      console.error("Admin get homepage benefits error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در دریافت تنظیمات مزیت‌ها",
      });
    }
  }
);



// ذخیره عنوان و وضعیت کلی بخش
app.put(
  "/api/admin/homepage/benefits/settings",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { is_active, eyebrow, title } = req.body;

      if (typeof is_active !== "boolean" ||
          typeof eyebrow !== "string" ||
          typeof title !== "string" ||
          !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات تنظیمات معتبر نیست.",
        });
      }

      const result = await pool.query(`
        UPDATE homepage_benefits_settings
        SET is_active = $1,
            eyebrow = $2,
            title = $3,
            updated_at = NOW()
        WHERE id = (
          SELECT id FROM homepage_benefits_settings
          ORDER BY id ASC LIMIT 1
        )
        RETURNING *
      `, [is_active, eyebrow.trim(), title.trim()]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "تنظیمات بخش پیدا نشد.",
        });
      }

      res.json({
        success: true,
        settings: result.rows[0],
      });
    } catch (error) {
      console.error("Update homepage benefits settings error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره تنظیمات بخش",
      });
    }
  }
);


// افزودن مزیت جدید
app.post(
  "/api/admin/homepage/benefits",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { title, description, icon, sort_order, is_active } = req.body;

      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان مزیت الزامی است.",
        });
      }

      const validIcons = ["truck", "package", "shield", "credit-card"];

      const selectedIcon = validIcons.includes(icon) ? icon : "truck";
      const order = Number.isInteger(Number(sort_order))
        ? Number(sort_order)
        : 0;

      const result = await pool.query(`
        INSERT INTO homepage_benefits
          (title, description, icon, sort_order, is_active)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
      `, [
        title.trim(),
        typeof description === "string" ? description.trim() : "",
        selectedIcon,
        order,
        typeof is_active === "boolean" ? is_active : true,
      ]);

      res.status(201).json({
        success: true,
        benefit: result.rows[0],
      });
    } catch (error) {
      console.error("Create homepage benefit error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در افزودن مزیت",
      });
    }
  }
);


// ویرایش مزیت
app.put(
  "/api/admin/homepage/benefits/:id",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { title, description, icon, sort_order, is_active } = req.body;
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0 ||
          typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات مزیت معتبر نیست.",
        });
      }

      const validIcons = ["truck", "package", "shield", "credit-card"];

      if (!validIcons.includes(icon)) {
        return res.status(400).json({
          success: false,
          message: "آیکون انتخاب‌شده معتبر نیست.",
        });
      }

      const order = Number.isInteger(Number(sort_order))
        ? Number(sort_order)
        : 0;

      const result = await pool.query(`
        UPDATE homepage_benefits
        SET title = $1,
            description = $2,
            icon = $3,
            sort_order = $4,
            is_active = $5,
            updated_at = NOW()
        WHERE id = $6
        RETURNING *
      `, [
        title.trim(),
        typeof description === "string" ? description.trim() : "",
        icon,
        order,
        typeof is_active === "boolean" ? is_active : true,
        id,
      ]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "مزیت پیدا نشد.",
        });
      }

      res.json({
        success: true,
        benefit: result.rows[0],
      });
    } catch (error) {
      console.error("Update homepage benefit error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ویرایش مزیت",
      });
    }
  }
);


// حذف مزیت
app.delete(
  "/api/admin/homepage/benefits/:id",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "شناسه مزیت معتبر نیست.",
        });
      }

      const result = await pool.query(`
        DELETE FROM homepage_benefits
        WHERE id = $1
        RETURNING id
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "مزیت پیدا نشد.",
        });
      }

      res.json({
        success: true,
        message: "مزیت با موفقیت حذف شد.",
      });
    } catch (error) {
      console.error("Delete homepage benefit error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف مزیت",
      });
    }
  }
);

app.get("/api/homepage/instagram", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM homepage_instagram WHERE id = 1"
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "تنظیمات اینستاگرام پیدا نشد",
      });
    }

    res.json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Instagram settings error:", error);
    res.status(500).json({ success: false });
  }
});


app.put(
  "/api/admin/homepage/instagram/settings",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        is_active,
        title,
        description,
        button_label,
        link_url,
      } = req.body;

      const result = await pool.query(
        `UPDATE homepage_instagram
         SET
           is_active = $1,
           title = $2,
           description = $3,
           button_label = $4,
           link_url = $5,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = 1
         RETURNING *`,
        [is_active, title, description, button_label, link_url]
      );

      res.json({
        success: true,
        settings: result.rows[0],
      });
    } catch (error) {
      console.error("Save Instagram settings error:", error);
      res.status(500).json({ success: false });
    }
  }
);


app.get("/api/homepage/footer", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM homepage_footer WHERE id = 1"
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "تنظیمات فوتر پیدا نشد",
      });
    }

    res.json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Footer settings error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت تنظیمات فوتر",
    });
  }
});

app.put(
  "/api/admin/homepage/footer/settings",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        brand_name,
        brand_description,
        quick_links_title,
        quick_links,
        support_title,
        support_links,
        instagram_text,
        instagram_username,
        instagram_url,
      } = req.body;

      const result = await pool.query(
        `UPDATE homepage_footer
         SET
           brand_name = $1,
           brand_description = $2,
           quick_links_title = $3,
           quick_links = $4,
           support_title = $5,
           support_links = $6,
           instagram_text = $7,
           instagram_username = $8,
           instagram_url = $9,
           updated_at = CURRENT_TIMESTAMP
         WHERE id = 1
         RETURNING *`,
        [
          brand_name,
          brand_description,
          quick_links_title,
          JSON.stringify(quick_links),
          support_title,
          JSON.stringify(support_links),
          instagram_text,
          instagram_username,
          instagram_url,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "تنظیمات فوتر پیدا نشد",
        });
      }

      res.json({
        success: true,
        settings: result.rows[0],
      });
    } catch (error) {
      console.error("Save footer settings error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره تنظیمات فوتر",
      });
    }
  }
);


/* ==========================================
   تنظیمات ظاهر کلی سایت
========================================== */

// دریافت تنظیمات ظاهر برای نمایش در سایت
app.get("/api/appearance", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM site_appearance_settings WHERE id = 1"
    );

    res.json({
      success: true,
      settings: result.rows[0] || null,
    });
  } catch (error) {
    console.error("Get appearance settings error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت تنظیمات ظاهر سایت",
    });
  }
});


// دریافت تنظیمات ظاهر در پنل مدیریت
app.get(
  "/api/admin/appearance",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const result = await pool.query(
        "SELECT * FROM site_appearance_settings WHERE id = 1"
      );

      res.json({
        success: true,
        settings: result.rows[0] || null,
      });
    } catch (error) {
      console.error("Admin appearance settings error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در دریافت تنظیمات ظاهر سایت",
      });
    }
  }
);


// ذخیره تنظیمات ظاهر از پنل مدیریت
app.put(
  "/api/admin/appearance",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        primary_color,
        secondary_color,
        accent_color,
        background_color,
        text_color,
        font_family,
        border_radius,
      } = req.body;

      const colors = [
        primary_color,
        secondary_color,
        accent_color,
        background_color,
        text_color,
      ];

      if (
        colors.some(
          (color) =>
            typeof color !== "string" ||
            !/^#[0-9A-Fa-f]{6}$/.test(color)
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "فرمت یکی از رنگ‌ها معتبر نیست",
        });
      }

      if (
        typeof font_family !== "string" ||
        !["Vazirmatn", "Tahoma", "Arial"].includes(font_family)
      ) {
        return res.status(400).json({
          success: false,
          message: "فونت انتخاب‌شده معتبر نیست",
        });
      }

      if (
        typeof border_radius !== "string" ||
        !/^(0|[0-9]+(px|rem))$/.test(border_radius)
      ) {
        return res.status(400).json({
          success: false,
          message: "مقدار گردی گوشه‌ها معتبر نیست",
        });
      }

      const result = await pool.query(
        `INSERT INTO site_appearance_settings (
          id,
          primary_color,
          secondary_color,
          accent_color,
          background_color,
          text_color,
          font_family,
          border_radius,
          updated_at
        )
        VALUES (1, $1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
        ON CONFLICT (id)
        DO UPDATE SET
          primary_color = EXCLUDED.primary_color,
          secondary_color = EXCLUDED.secondary_color,
          accent_color = EXCLUDED.accent_color,
          background_color = EXCLUDED.background_color,
          text_color = EXCLUDED.text_color,
          font_family = EXCLUDED.font_family,
          border_radius = EXCLUDED.border_radius,
          updated_at = CURRENT_TIMESTAMP
        RETURNING *`,
        [
          primary_color,
          secondary_color,
          accent_color,
          background_color,
          text_color,
          font_family,
          border_radius,
        ]
      );

      res.json({
        success: true,
        message: "تنظیمات ظاهر سایت با موفقیت ذخیره شد",
        settings: result.rows[0],
      });
    } catch (error) {
      console.error("Save appearance settings error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره تنظیمات ظاهر سایت",
      });
    }
  }
);


// =======================================
// دریافت محصولات
// GET /api/products
// ========================================

app.get("/api/products", async (req, res) => {
  try {
  const {
  category,
  subcategory,
  search,
  q,
  sort = "newest",
  campaign_id,
} = req.query;

    if (search !== undefined && q !== undefined) {
      return res.status(400).json({
        success: false,
        message: "فقط یکی از پارامترهای search یا q را ارسال کنید",
      });
    }

    const searchTerm = search ?? q;

    const page = parseInteger(req.query.page ?? 1);
    const limit = parseInteger(req.query.limit ?? 12);

    if (
      page === null ||
      page < 1 ||
      limit === null ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "شماره صفحه یا تعداد محصولات معتبر نیست",
      });
    }

    const validSorts = ["price-asc", "price-desc", "newest"];

    if (!validSorts.includes(sort)) {
      return res.status(400).json({
        success: false,
        message: "نوع مرتب‌سازی معتبر نیست",
      });
    }

    const conditions = ["p.is_active = TRUE"];
    const values = [];

    if (campaign_id !== undefined) {
  const campaignId = parseInteger(campaign_id);

  if (campaignId === null || campaignId < 1) {
    return res.status(400).json({
      success: false,
      message: "شناسه جشنواره معتبر نیست",
    });
  }

  values.push(campaignId);

  conditions.push(`
    EXISTS (
      SELECT 1
      FROM campaign_product_discounts cpd
      JOIN discount_campaigns dc
        ON dc.id = cpd.campaign_id
      WHERE cpd.product_id = p.id
        AND cpd.campaign_id = $${values.length}
        AND dc.is_active = TRUE
        AND (dc.starts_at IS NULL OR dc.starts_at <= NOW())
        AND (dc.ends_at IS NULL OR dc.ends_at >= NOW())
    )
  `);
}


    if (category) {
      values.push(category);
      conditions.push(`c.slug = $${values.length}`);
    }

    if (subcategory) {
      values.push(subcategory);
      conditions.push(`s.slug = $${values.length}`);
    }

    if (searchTerm !== undefined) {
      if (typeof searchTerm !== "string") {
        return res.status(400).json({
          success: false,
          message: "عبارت جست‌وجو معتبر نیست",
        });
      }

      const trimmedSearch = searchTerm.trim();

      if (trimmedSearch) {
        values.push(`%${trimmedSearch}%`);

        conditions.push(
          `(p.name ILIKE $${values.length}
            OR p.description ILIKE $${values.length})`
        );
      }
    }

    const whereClause = conditions.join(" AND ");

    let orderClause = "p.created_at DESC";

    if (sort === "price-asc") {
      orderClause = "COALESCE(pd.discounted_price, p.price) ASC";
    } else if (sort === "price-desc") {
      orderClause = "COALESCE(pd.discounted_price, p.price) DESC";
    }

    // تعداد کل محصولات
    const countResult = await pool.query(
      `SELECT COUNT(*) AS total
       FROM products p
       LEFT JOIN categories c ON p.category = c.slug
       LEFT JOIN subcategories s ON p.subcategory_id = s.id
       WHERE ${whereClause}`,
      values
    );

    const total = Number(countResult.rows[0].total);
    const offset = (page - 1) * limit;
    const queryValues = [...values, limit, offset];

    // دریافت محصولات همراه با تخفیف معتبر
    const productsResult = await pool.query(
      `SELECT
        p.id,
        p.name,
        p.description,
        p.price,
        p.category,
        p.stock,
        p.images,
        p.is_active,
        p.subcategory_id,
        p.created_at,

        CASE
          WHEN pd.discount_type IS NOT NULL
          THEN pd.discounted_price
          ELSE NULL
        END AS discounted_price,

        pd.discount_type AS discount_type,

        pd.campaign_id AS campaign_id,

        pd.discount_value AS discount_value,

        CASE
          WHEN pd.discount_type IS NOT NULL
            AND p.price > 0
          THEN ROUND(
            ((p.price - pd.discounted_price) / p.price) * 100
          )::INTEGER
          ELSE NULL
        END AS discount_percent,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pv.id,
                'color', pv.color,
                'size', pv.size,
                'stock', pv.stock
              )
              ORDER BY pv.id
            )
            FROM product_variants pv
            WHERE pv.product_id = p.id
              AND pv.is_active = TRUE
          ),
          '[]'::json
        ) AS variants,

        c.name AS category_name,
        c.slug AS category_slug,
        s.name AS subcategory_name,
        s.slug AS subcategory_slug

       FROM products p

       LEFT JOIN categories c ON p.category = c.slug
       LEFT JOIN subcategories s ON p.subcategory_id = s.id

       ${productDiscountJoin}

       WHERE ${whereClause}

       ORDER BY ${orderClause}
       LIMIT $${values.length + 1}
       OFFSET $${values.length + 2}`,
      queryValues
    );

    return res.status(200).json({
      success: true,
      products: productsResult.rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get products error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت محصولات با خطا مواجه شد",
    });
  }
});



// ========================================
// دریافت پرفروش‌ترین محصولات
// GET /api/products/bestsellers
// ========================================

app.get("/api/products/bestsellers", async (req, res) => {
  try {
    const limit = parseInteger(req.query.limit ?? 10);

    if (limit === null || limit < 1 || limit > 100) {
      return res.status(400).json({
        success: false,
        message: "تعداد محصولات معتبر نیست",
      });
    }

    const result = await pool.query(
      `
      SELECT
        p.id,
        p.name,
        p.description,
        p.price,
        p.category,
        p.stock,
        p.images,
        p.is_active,
        p.subcategory_id,
        p.created_at,

        CASE
          WHEN pd.discount_type IS NOT NULL
          THEN pd.discounted_price
          ELSE NULL
        END AS discounted_price,

        pd.discount_type AS discount_type,
        pd.discount_value AS discount_value,

        CASE
          WHEN pd.discount_type IS NOT NULL
            AND p.price > 0
          THEN ROUND(
            ((p.price - pd.discounted_price) / p.price) * 100
          )::INTEGER
          ELSE NULL
        END AS discount_percent,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pv.id,
                'color', pv.color,
                'size', pv.size,
                'stock', pv.stock
              )
              ORDER BY pv.id
            )
            FROM product_variants pv
            WHERE pv.product_id = p.id
              AND pv.is_active = TRUE
          ),
          '[]'::json
        ) AS variants,

        c.name AS category_name,
        c.slug AS category_slug,
        s.name AS subcategory_name,
        s.slug AS subcategory_slug,

        SUM(oi.quantity)::INTEGER AS sold_quantity

      FROM products p

      INNER JOIN order_items oi
        ON oi.product_id = p.id

      INNER JOIN orders o
        ON o.id = oi.order_id

      LEFT JOIN categories c
        ON p.category = c.slug

      LEFT JOIN subcategories s
        ON p.subcategory_id = s.id

      ${productDiscountJoin}

      WHERE p.is_active = TRUE
        AND o.payment_status = 'paid'

      GROUP BY
        p.id,
        c.name,
        c.slug,
        s.name,
        s.slug,
        pd.discount_type,
        pd.discounted_price,
        pd.discount_value

      ORDER BY sold_quantity DESC, p.created_at DESC

      LIMIT $1
      `,
      [limit]
    );

    return res.status(200).json({
      success: true,
      products: result.rows,
    });

  } catch (error) {
    console.error("Get bestselling products error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت پرفروش‌ترین محصولات با خطا مواجه شد",
    });
  }
});

// ========================================
// دریافت یک محصول با شناسه
// GET /api/products/:id
// ========================================

app.get("/api/products/:id", async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "شناسه محصول معتبر نیست",
      });
    }

    const result = await pool.query(
      `SELECT
        p.id,
        p.name,
        p.description,
        p.price,
        p.category,
        p.stock,
        p.images,
        p.is_active,
        p.subcategory_id,
        p.created_at,

        CASE
          WHEN pd.discount_type IS NOT NULL
          THEN pd.discounted_price
          ELSE NULL
        END AS discounted_price,

        pd.discount_type AS discount_type,

        pd.discount_value AS discount_value,

        CASE
          WHEN pd.discount_type IS NOT NULL
            AND p.price > 0
          THEN ROUND(
            ((p.price - pd.discounted_price) / p.price) * 100
          )::INTEGER
          ELSE NULL
        END AS discount_percent,

        COALESCE(
          (
            SELECT json_agg(
              json_build_object(
                'id', pv.id,
                'color', pv.color,
                'size', pv.size,
                'stock', pv.stock
              )
              ORDER BY pv.id
            )
            FROM product_variants pv
            WHERE pv.product_id = p.id
              AND pv.is_active = TRUE
          ),
          '[]'::json
        ) AS variants,

        c.name AS category_name,
        c.slug AS category_slug,
        s.name AS subcategory_name,
        s.slug AS subcategory_slug

       FROM products p

       LEFT JOIN categories c ON p.category = c.slug
       LEFT JOIN subcategories s ON p.subcategory_id = s.id

       ${productDiscountJoin}

       WHERE p.id = $1
         AND p.is_active = TRUE

       LIMIT 1`,
      [Number(id)]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "محصول موردنظر پیدا نشد",
      });
    }

    return res.status(200).json({
      success: true,
      product: result.rows[0],
    });
  } catch (error) {
    console.error("Get product error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت محصول با خطا مواجه شد",
    });
  }
});


// ========================================
// افزودن محصول
// POST /api/products
// ========================================

app.post(
  "/api/products",
  authenticateAdminToken,
  requirePermission("products.create"), adminWriteLimiter,
  async (req, res) => {
    const product = normalizeProductData(req.body);

    if (!product) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات محصول معتبر نیست",
      });
    }

    try {
      const relation = await validateProductRelations(
        product.category,
        product.subcategoryId
      );

      if (!relation.valid) {
        return res.status(400).json({
          success: false,
          message: relation.message,
        });
      }

      const client = await pool.connect();
      let transactionStarted = false;

      try {
        await client.query("BEGIN");
        transactionStarted = true;

        // ثبت محصول
        const result = await client.query(
          `INSERT INTO products (
            name,
            description,
            price,
            category,
            stock,
            images,
            subcategory_id,
            created_at,
            updated_at
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, NOW(), NOW())
          RETURNING *`,
          [
            product.name,
            product.description,
            product.price,
            relation.categorySlug,
            product.stock,
            JSON.stringify(product.images),
            product.subcategoryId,
          ]
        );

        const newProduct = result.rows[0];
        const productId = newProduct.id;

        // ثبت تنوع‌های محصول
        for (const variant of product.variants) {
          await client.query(
            `INSERT INTO product_variants (
              product_id,
              color,
              size,
              stock,
              is_active,
              created_at,
              updated_at
            )
            VALUES ($1, $2, $3, $4, TRUE, NOW(), NOW())`,
            [
              productId,
              variant.color,
              variant.size,
              variant.stock,
            ]
          );
        }

        // دریافت تنوع‌های ثبت‌شده
        const variantsResult = await client.query(
          `SELECT id, color, size, stock
           FROM product_variants
           WHERE product_id = $1
             AND is_active = TRUE
           ORDER BY id`,
          [productId]
        );

        await client.query("COMMIT");
        transactionStarted = false;

        return res.status(201).json({
          success: true,
          message: "محصول با موفقیت ثبت شد",
          product: {
            ...newProduct,
            variants: variantsResult.rows,
          },
        });
      } catch (error) {
        if (transactionStarted) {
          await client.query("ROLLBACK");
        }

        throw error;
      } finally {
        client.release();
      }
    } catch (error) {
      console.error("خطا در افزودن محصول:", error);

      return handleDatabaseError(
        error,
        res,
        "افزودن محصول با خطا مواجه شد"
      );
    }
  }
);


// ========================================
// ویرایش محصول
// PUT /api/products/:id
// ========================================

app.put(
  "/api/products/:id",
  authenticateAdminToken,
  requirePermission("products.update"), adminWriteLimiter,
  async (req, res) => {
    const client = await pool.connect();

    try {
      const { id } = req.params;

      if (!validId(id)) {
        client.release();
        return res.status(400).json({
          success: false,
          message: "شناسه محصول معتبر نیست",
        });
      }

      const product = normalizeProductData(req.body);

      if (!product) {
        client.release();
        return res.status(400).json({
          success: false,
          message: "اطلاعات محصول معتبر نیست",
        });
      }

      const relation = await validateProductRelations(
        product.category,
        product.subcategoryId
      );

      if (!relation.valid) {
        client.release();
        return res.status(400).json({
          success: false,
          message: relation.message,
        });
      }

      await client.query("BEGIN");

      const existingProduct = await client.query(
        `SELECT id
         FROM products
         WHERE id = $1
         FOR UPDATE`,
        [Number(id)]
      );

      if (existingProduct.rowCount === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          success: false,
          message: "محصول موردنظر پیدا نشد",
        });
      }

      const result = await client.query(
        `UPDATE products
         SET
          name = $1,
          description = $2,
          price = $3,
          category = $4,
          stock = $5,
          images = $6,
          subcategory_id = $7,
          updated_at = NOW()
          WHERE id = $8
         RETURNING *`,
        [
          product.name,
          product.description,
          product.price,
          relation.categorySlug,
          product.stock,
          JSON.stringify(product.images),
          product.subcategoryId,
          Number(id),
        ]
      );

      const existingVariants = await client.query(
        `SELECT id
         FROM product_variants
         WHERE product_id = $1
         FOR UPDATE`,
        [Number(id)]
      );

      const submittedIds = product.variants
        .filter((variant) => variant.id !== undefined)
        .map((variant) => Number(variant.id));

      for (const variantId of submittedIds) {
        const belongsToProduct = existingVariants.rows.some(
          (variant) => Number(variant.id) === variantId
        );

        if (!belongsToProduct) {
          await client.query("ROLLBACK");
          return res.status(400).json({
            success: false,
            message: "شناسه یکی از تنوع‌ها معتبر نیست",
          });
        }
      }

      await client.query(
        `UPDATE product_variants
         SET is_active = FALSE,
             updated_at = NOW()
         WHERE product_id = $1
           AND is_active = TRUE
           AND NOT (id = ANY($2::bigint[]))`,
        [Number(id), submittedIds]
      );

      for (const variant of product.variants) {
        if (variant.id !== undefined) {
          await client.query(
            `UPDATE product_variants
             SET color = $1,
                 size = $2,
                 stock = $3,
                 is_active = TRUE,
                 updated_at = NOW()
             WHERE id = $4
               AND product_id = $5`,
            [
              variant.color,
              variant.size,
              variant.stock,
              Number(variant.id),
              Number(id),
            ]
          );
        } else {
          await client.query(
            `INSERT INTO product_variants (
              product_id,
              color,
              size,
              stock,
              is_active,
              created_at,
              updated_at
            )
            VALUES ($1, $2, $3, $4, TRUE, NOW(), NOW())`,
            [
              Number(id),
              variant.color,
              variant.size,
              variant.stock,
            ]
          );
        }
      }

     let updatedProduct = result;

if (product.variants.length > 0) {
  const stockResult = await client.query(
    `SELECT COALESCE(SUM(stock), 0) AS total_stock
     FROM product_variants
     WHERE product_id = $1
       AND is_active = TRUE`,
    [Number(id)]
  );

  const totalStock = Number(stockResult.rows[0].total_stock);

  updatedProduct = await client.query(
    `UPDATE products
     SET stock = $1
     WHERE id = $2
     RETURNING *`,
    [totalStock, Number(id)]
  );
}

      await client.query("COMMIT");

      const variantsResult = await client.query(
        `SELECT id, color, size, stock
         FROM product_variants
         WHERE product_id = $1
           AND is_active = TRUE
         ORDER BY id`,
        [Number(id)]
      );

      return res.status(200).json({
        success: true,
        message: "محصول با موفقیت ویرایش شد",
        product: {
          ...updatedProduct.rows[0],
          variants: variantsResult.rows,
        },
      });
    } catch (error) {
      await client.query("ROLLBACK");

      console.error("خطا در ویرایش محصول:", error);

      return handleDatabaseError(
        error,
        res,
        "ویرایش محصول با خطا مواجه شد"
      );
    } finally {
      client.release();
    }
  }
);


// ========================================
// حذف محصول (غیرفعال‌سازی)
// DELETE /api/products/:id
// ========================================

app.delete("/api/products/:id", authenticateAdminToken,
   requirePermission("products.delete"), adminWriteLimiter,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه محصول معتبر نیست",
        });
      }

      const result = await pool.query(
        `UPDATE products
         SET is_active = FALSE
         WHERE id = $1 AND is_active = TRUE
         RETURNING id`,
        [Number(id)]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "محصول پیدا نشد یا قبلاً غیرفعال شده است",
        });
      }

      return res.status(200).json({
        success: true,
        message: "محصول با موفقیت غیرفعال شد",
        id: result.rows[0].id,
      });
    } catch (error) {
      return handleDatabaseError(
        error,
        res,
        "حذف محصول با خطا مواجه شد"
      );
    }
  }
);


app.get(
  "/api/admin/categories",
  authenticateAdminToken,
  requirePermission("categories.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          id,
          name,
          slug,
          description,
          image_url,
          is_active,
          created_at,
          updated_at
        FROM categories
        ORDER BY id ASC
      `);

      res.json(result.rows);
    } catch (error) {
      console.error("Get all admin categories error:", error);
      res.status(500).json({
        message: "خطا در دریافت دسته‌بندی‌ها"
      });
    }
  }
);


// ========================================
// دریافت دسته‌بندی‌ها
// GET /api/categories
// ========================================

app.get("/api/categories", async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        name,
        slug,
        description,
        image_url,
        is_active,
        created_at,
        updated_at
       FROM categories
       WHERE is_active = TRUE
       ORDER BY id ASC`
    );

    return res.status(200).json({
      success: true,
      categories: result.rows,
    });
  } catch (error) {
    console.error("Get categories error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت دسته‌بندی‌ها با خطا مواجه شد",
    });
  }
});



// ========================================
// تنظیمات نمایش دسته‌بندی‌های صفحه اصلی
// ========================================

// دریافت تنظیمات
app.get("/api/homepage/category-settings", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT circle_size, circle_gap
      FROM homepage_category_settings
      ORDER BY id ASC
      LIMIT 1
    `);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "تنظیمات دسته‌بندی پیدا نشد",
      });
    }

    res.json({
      success: true,
      settings: result.rows[0],
    });
  } catch (error) {
    console.error("Get homepage category settings error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت تنظیمات",
    });
  }
});

// ذخیره تنظیمات
app.put(
  "/api/admin/homepage/category-settings",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { circle_size, circle_gap } = req.body;

      const validSizes = ["small", "medium", "large"];
      const validGaps = ["small", "medium", "large"];

      if (
        !validSizes.includes(circle_size) ||
        !validGaps.includes(circle_gap)
      ) {
        return res.status(400).json({
          success: false,
          message: "مقادیر اندازه یا فاصله معتبر نیستند",
        });
      }

      const result = await pool.query(
        `
        UPDATE homepage_category_settings
        SET
          circle_size = $1,
          circle_gap = $2,
          updated_at = NOW()
        WHERE id = (
          SELECT id
          FROM homepage_category_settings
          ORDER BY id ASC
          LIMIT 1
        )
        RETURNING circle_size, circle_gap
        `,
        [circle_size, circle_gap]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "ردیف تنظیمات پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "تنظیمات با موفقیت ذخیره شد",
        settings: result.rows[0],
      });
    } catch (error) {
      console.error("Update homepage category settings error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره تنظیمات",
      });
    }
  }
);


// ========================================
// افزودن دسته‌بندی
// POST /api/categories
// ========================================

app.post(
  "/api/categories",
  authenticateAdminToken,
  requirePermission("categories.create"), adminImageUploadLimiter, adminWriteLimiter,
  upload.single("image"), validateUploadedImages,
  async (req, res) => {
    try {
      const { name, slug, description } = req.body;

      const image_url = req.file
        ? `/uploads/${req.file.filename}`
        : null;

      const result = await pool.query(
        `INSERT INTO categories (name, slug, description, image_url, is_active)
         VALUES ($1, $2, $3, $4, TRUE)
         RETURNING *`,
        [name, slug, description || null, image_url]
      );

      res.status(201).json({
        success: true,
        category: result.rows[0],
      });
    } catch (error) {
      console.error("خطا در ثبت دسته‌بندی:", error);
      res.status(500).json({ message: "خطا در ثبت دسته‌بندی" });
    }
  }
);

// ========================================
// ویرایش دسته‌بندی
// PUT /api/categories/:id
// ========================================

app.put("/api/categories/:id", authenticateAdminToken, requirePermission("categories.update"),
 adminImageUploadLimiter, adminWriteLimiter, upload.single("image"), validateUploadedImages,
  async (req, res) => {
    const client = await pool.connect();

    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه دسته‌بندی معتبر نیست",
        });
      }

      const category = normalizeCategoryData(req.body);

      if (!category) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات دسته‌بندی معتبر نیست",
        });
      }

      await client.query("BEGIN");

      const existingResult = await client.query(
        `SELECT slug, image_url
         FROM categories
         WHERE id = $1
         FOR UPDATE`,
        [Number(id)]
      );

      if (existingResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "دسته‌بندی موردنظر پیدا نشد",
        });
      }

      const oldSlug = existingResult.rows[0].slug;
      const oldImage = existingResult.rows[0].image_url;

      const image_url = req.file
        ? `/uploads/${req.file.filename}`
        : oldImage;

      const result = await client.query(
        `UPDATE categories
         SET
          name = $1,
          slug = $2,
          description = $3,
          image_url = $4,
          updated_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [
          category.name,
          category.slug,
          category.description,
          image_url,
          Number(id),
        ]
      );

      if (oldSlug !== category.slug) {
        await client.query(
          `UPDATE products
           SET category = $1
           WHERE category = $2`,
          [category.slug, oldSlug]
        );
      }

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "دسته‌بندی با موفقیت ویرایش شد",
        category: result.rows[0],
      });
    } catch (error) {
      await client.query("ROLLBACK");

      return handleDatabaseError(
        error,
        res,
        "ویرایش دسته‌بندی با خطا مواجه شد"
      );
    } finally {
      client.release();
    }
  }
);


// ========================================
// حذف دسته‌بندی (غیرفعال‌سازی)
// DELETE /api/categories/:id
// ========================================

app.delete(
  "/api/categories/:id",
  authenticateAdminToken, requirePermission("categories.delete"), adminWriteLimiter, async (req, res) => {
    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه دسته‌بندی معتبر نیست",
        });
      }

      // بررسی وجود زیردسته فعال
      const subcategoriesResult = await pool.query(
        `SELECT id
         FROM subcategories
         WHERE category_id = $1
           AND is_active = TRUE
         LIMIT 1`,
        [Number(id)]
      );

      if (subcategoriesResult.rowCount > 0) {
        return res.status(409).json({
          success: false,
          message: "ابتدا زیردسته‌های فعال این دسته‌بندی را غیرفعال کنید",
        });
      }

      const result = await pool.query(
        `UPDATE categories
         SET
          is_active = FALSE,
          updated_at = NOW()
         WHERE id = $1
           AND is_active = TRUE
         RETURNING id`,
        [Number(id)]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "دسته‌بندی پیدا نشد یا قبلاً غیرفعال شده است",
        });
      }

      return res.status(200).json({
        success: true,
        message: "دسته‌بندی با موفقیت غیرفعال شد",
        id: result.rows[0].id,
      });
    } catch (error) {
      return handleDatabaseError(
        error,
        res,
        "غیرفعال‌سازی دسته‌بندی با خطا مواجه شد"
      );
    }
  }
);


app.patch(
  "/api/categories/:id/activate",
  authenticateAdminToken,
  requirePermission("categories.update"), adminWriteLimiter,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          message: "شناسه دسته‌بندی نامعتبر است"
        });
      }

      const result = await pool.query(
        `
        UPDATE categories
        SET
          is_active = TRUE,
          updated_at = NOW()
        WHERE id = $1
          AND is_active = FALSE
        RETURNING *
        `,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          message: "دسته‌بندی پیدا نشد یا قبلاً فعال است"
        });
      }

      res.json({
        message: "دسته‌بندی با موفقیت فعال شد",
        category: result.rows[0]
      });
    } catch (error) {
      console.error("Activate category error:", error);
      res.status(500).json({
        message: "خطا در فعال‌سازی دسته‌بندی"
      });
    }
  }
);

// ========================================
// دریافت زیردسته‌ها
// GET /api/subcategories
// ========================================

app.get("/api/subcategories", async (req, res) => {
  try {
    const { category_id } = req.query;

    const values = [];
    let whereClause = "s.is_active = TRUE AND c.is_active = TRUE";

    if (category_id !== undefined) {
      if (!validId(category_id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه دسته‌بندی معتبر نیست",
        });
      }

      values.push(Number(category_id));
      whereClause += ` AND s.category_id = $${values.length}`;
    }

    const result = await pool.query(
      `SELECT
        s.id,
        s.name,
        s.slug,
        s.category_id,
        s.is_active,
        s.created_at,
        s.updated_at,
        c.name AS category_name,
        c.slug AS category_slug
       FROM subcategories s
       INNER JOIN categories c ON s.category_id = c.id
       WHERE ${whereClause}
       ORDER BY s.id ASC`,
      values
    );

    return res.status(200).json({
      success: true,
      subcategories: result.rows,
    });
  } catch (error) {
    console.error("Get subcategories error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت زیردسته‌ها با خطا مواجه شد",
    });
  }
});


// ========================================
// دریافت همه زیردسته‌ها برای مدیریت
// GET /api/admin/subcategories
// ========================================

app.get(
  "/api/admin/subcategories",
  authenticateAdminToken,
  requirePermission("subcategories.view"),
  async (req, res) => {
    try {
      const { category_id } = req.query;

      const values = [];
      let whereClause = "1 = 1";

      if (category_id !== undefined) {
        if (!validId(category_id)) {
          return res.status(400).json({
            success: false,
            message: "شناسه دسته‌بندی معتبر نیست",
          });
        }

        values.push(Number(category_id));
        whereClause += ` AND s.category_id = $${values.length}`;
      }

      const result = await pool.query(
        `SELECT
          s.id,
          s.name,
          s.slug,
          s.category_id,
          s.is_active,
          s.created_at,
          s.updated_at,
          c.name AS category_name,
          c.slug AS category_slug
         FROM subcategories s
         INNER JOIN categories c ON s.category_id = c.id
         WHERE ${whereClause}
         ORDER BY s.id ASC`,
        values
      );

      return res.status(200).json({
        success: true,
        subcategories: result.rows,
      });
    } catch (error) {
      console.error("Get admin subcategories error:", error);

      return res.status(500).json({
        success: false,
        message: "دریافت زیردسته‌ها با خطا مواجه شد",
      });
    }
  }
);

// ========================================
// افزودن زیردسته
// POST /api/subcategories
// ========================================

app.post(
  "/api/subcategories",
  authenticateAdminToken, requirePermission("subcategories.create"), adminWriteLimiter, async (req, res) => {
    try {
      const subcategory = normalizeSubcategoryData(req.body);

      if (!subcategory) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات زیردسته معتبر نیست",
        });
      }

      // بررسی فعال بودن دسته‌بندی اصلی
      const categoryResult = await pool.query(
        `SELECT id
         FROM categories
         WHERE id = $1 AND is_active = TRUE`,
        [subcategory.category_id]
      );

      if (categoryResult.rowCount === 0) {
        return res.status(400).json({
          success: false,
          message: "دسته‌بندی اصلی وجود ندارد یا غیرفعال است",
        });
      }

      const result = await pool.query(
        `INSERT INTO subcategories (
          name,
          slug,
          category_id,
          is_active
        )
        VALUES ($1, $2, $3, TRUE)
        RETURNING *`,
        [
          subcategory.name,
          subcategory.slug,
          subcategory.category_id,
        ]
      );

      return res.status(201).json({
        success: true,
        message: "زیردسته با موفقیت اضافه شد",
        subcategory: result.rows[0],
      });
    } catch (error) {
      return handleDatabaseError(
        error,
        res,
        "افزودن زیردسته با خطا مواجه شد"
      );
    }
  }
);

// ========================================
// ویرایش زیردسته
// PUT /api/subcategories/:id
// ========================================

app.put(
  "/api/subcategories/:id",
  authenticateAdminToken, requirePermission("subcategories.update"), adminWriteLimiter, async (req, res) => {
    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه زیردسته معتبر نیست",
        });
      }

      const subcategory = normalizeSubcategoryData(req.body);

      if (!subcategory) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات زیردسته معتبر نیست",
        });
      }

      // بررسی وجود دسته‌بندی اصلی و فعال بودن آن
      const categoryResult = await pool.query(
        `SELECT id
         FROM categories
         WHERE id = $1 AND is_active = TRUE`,
        [subcategory.category_id]
      );

      if (categoryResult.rowCount === 0) {
        return res.status(400).json({
          success: false,
          message: "دسته‌بندی اصلی وجود ندارد یا غیرفعال است",
        });
      }

      const result = await pool.query(
        `UPDATE subcategories
         SET
          name = $1,
          slug = $2,
          category_id = $3,
          updated_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [
          subcategory.name,
          subcategory.slug,
          subcategory.category_id,
          Number(id),
        ]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "زیردسته موردنظر پیدا نشد",
        });
      }

      return res.status(200).json({
        success: true,
        message: "زیردسته با موفقیت ویرایش شد",
        subcategory: result.rows[0],
      });
    } catch (error) {
      return handleDatabaseError(
        error,
        res,
        "ویرایش زیردسته با خطا مواجه شد"
      );
    }
  }
);

// ========================================
// حذف زیردسته (غیرفعال‌سازی)
// DELETE /api/subcategories/:id
// ========================================

app.delete(
  "/api/subcategories/:id",
  authenticateAdminToken, requirePermission("subcategories.delete"), adminWriteLimiter,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه زیردسته معتبر نیست",
        });
      }

      const result = await pool.query(
        `UPDATE subcategories
         SET
          is_active = FALSE,
          updated_at = NOW()
         WHERE id = $1
           AND is_active = TRUE
         RETURNING id`,
        [Number(id)]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "زیردسته پیدا نشد یا قبلاً غیرفعال شده است",
        });
      }

      return res.status(200).json({
        success: true,
        message: "زیردسته با موفقیت غیرفعال شد",
        id: result.rows[0].id,
      });
    } catch (error) {
      return handleDatabaseError(
        error,
        res,
        "غیرفعال‌سازی زیردسته با خطا مواجه شد"
      );
    }
  }
);

// ========================================
// فعال‌سازی مجدد زیردسته
// PATCH /api/subcategories/:id/activate
// ========================================

app.patch(
  "/api/subcategories/:id/activate",
  authenticateAdminToken,
  requirePermission("subcategories.update"), adminWriteLimiter,
  async (req, res) => {
    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه زیردسته معتبر نیست",
        });
      }

      const result = await pool.query(
        `UPDATE subcategories
         SET
           is_active = TRUE,
           updated_at = NOW()
         WHERE id = $1
           AND is_active = FALSE
         RETURNING *`,
        [id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "زیردسته پیدا نشد یا قبلاً فعال است",
        });
      }

      return res.status(200).json({
        success: true,
        message: "زیردسته با موفقیت فعال شد",
        subcategory: result.rows[0],
      });
    } catch (error) {
      console.error("Activate subcategory error:", error);

      return res.status(500).json({
        success: false,
        message: "فعال‌سازی زیردسته با خطا مواجه شد",
      });
    }
  }
);

// ========================================
// دریافت آدرس‌های کاربر
// GET /api/addresses
// ========================================

app.get("/api/addresses", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
        id,
        recipient_name,
        recipient_phone,
        province,
        city,
        postal_code,
        full_address,
        plaque,
        unit,
        is_default,
        created_at
       FROM addresses
       WHERE user_id = $1
       ORDER BY is_default DESC, created_at DESC`,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      addresses: result.rows,
    });
  } catch (error) {
    console.error("Get addresses error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت آدرس‌ها با خطا مواجه شد",
    });
  }
});


// ========================================
// ثبت آدرس جدید
// POST /api/addresses
// ========================================

app.post("/api/addresses", authenticateToken, async (req, res) => {
  try {
    const {
      recipient_name,
      recipient_phone,
      province,
      city,
      postal_code = null,
      full_address,
      plaque = null,
      unit = null,
      is_default = false,
    } = req.body || {};

    if (
      typeof recipient_name !== "string" ||
      !recipient_name.trim() ||
      typeof recipient_phone !== "string" ||
      !/^09\d{9}$/.test(recipient_phone) ||
      typeof province !== "string" ||
      !province.trim() ||
      typeof city !== "string" ||
      !city.trim() ||
      typeof full_address !== "string" ||
      !full_address.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات آدرس معتبر یا کامل نیست",
      });
    }

    if (
      postal_code !== null &&
      typeof postal_code !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "کد پستی معتبر نیست",
      });
    }

    if (
      plaque !== null &&
      typeof plaque !== "string" &&
      typeof plaque !== "number"
    ) {
      return res.status(400).json({
        success: false,
        message: "پلاک معتبر نیست",
      });
    }

    if (
      unit !== null &&
      typeof unit !== "string" &&
      typeof unit !== "number"
    ) {
      return res.status(400).json({
        success: false,
        message: "واحد معتبر نیست",
      });
    }

    if (typeof is_default !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "وضعیت آدرس پیش‌فرض معتبر نیست",
      });
    }

    const result = await pool.query(
      `INSERT INTO addresses (
        user_id,
        recipient_name,
        recipient_phone,
        province,
        city,
        postal_code,
        full_address,
        plaque,
        unit,
        is_default
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *`,
      [
        req.user.id,
        recipient_name.trim(),
        recipient_phone,
        province.trim(),
        city.trim(),
        postal_code?.trim() || null,
        full_address.trim(),
        plaque === null ? null : String(plaque).trim(),
        unit === null ? null : String(unit).trim(),
        is_default,
      ]
    );

    return res.status(201).json({
      success: true,
      message: "آدرس با موفقیت ثبت شد",
      address: result.rows[0],
    });
  } catch (error) {
    console.error("Create address error:", error);

    return res.status(500).json({
      success: false,
      message: "ثبت آدرس با خطا مواجه شد",
    });
  }
});




// ========================================
// ثبت سفارش جدید
// POST /api/orders
// ========================================

app.post("/api/orders", authenticateToken, orderCreationLimiter,  async (req, res) => {
  let client;

  try {
    const userId = req.user.id;
    const {
  addressId,
  items,
  customerNote = null,
  couponCode = null
} = req.body || {};
    // بررسی اطلاعات ورودی
    if (!validId(addressId)) {
      return res.status(400).json({
        success: false,
        message: "آدرس انتخاب‌شده معتبر نیست",
      });
    }

    if (!Array.isArray(items) || items.length === 0 || items.length > 100) {
      return res.status(400).json({
        success: false,
        message: "سبد خرید خالی یا نامعتبر است",
      });
    }

    if (
      customerNote !== null &&
      (typeof customerNote !== "string" || customerNote.length > 2000)
    ) {
      return res.status(400).json({
        success: false,
        message: "توضیحات سفارش معتبر نیست",
      });
    }

    // مجموع تعداد هر محصول
    const quantities = new Map();

    // تعداد هر تنوع بر اساس شناسه واقعی آن
    const variantsByProduct = new Map();

    // بررسی و تجمیع اقلام سبد خرید
    for (const item of items) {
      if (!validId(item?.productId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه یکی از محصولات معتبر نیست",
        });
      }

      if (!validId(item?.variantId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه تنوع یکی از محصولات معتبر نیست. لطفاً محصول را دوباره به سبد خرید اضافه کنید.",
        });
      }

      const quantity = parseInteger(item?.quantity);

      if (quantity === null || quantity < 1 || quantity > 100) {
        return res.status(400).json({
          success: false,
          message: "تعداد یکی از محصولات معتبر نیست",
        });
      }

      const productId = Number(item.productId);
      const variantId = Number(item.variantId);

      // مجموع تعداد محصول
      const newQuantity = (quantities.get(productId) || 0) + quantity;

      if (newQuantity > 100) {
        return res.status(400).json({
          success: false,
          message: "تعداد محصول بیش از حد مجاز است",
        });
      }

      quantities.set(productId, newQuantity);

      // تجمیع تعداد هر تنوع
      if (!variantsByProduct.has(productId)) {
        variantsByProduct.set(productId, new Map());
      }

      const variants = variantsByProduct.get(productId);

      const newVariantQuantity =
        (variants.get(variantId) || 0) + quantity;

      variants.set(variantId, newVariantQuantity);
    }

    const productIds = [...quantities.keys()];

    const variantIds = [
      ...new Set(
        [...variantsByProduct.values()].flatMap((variants) =>
          [...variants.keys()]
        )
      ),
    ];

    client = await pool.connect();

    await client.query("BEGIN");

    // بررسی آدرس و مالکیت آن
    const addressResult = await client.query(
      `SELECT
        recipient_name,
        recipient_phone,
        province,
        city,
        postal_code,
        full_address,
        plaque,
        unit
       FROM addresses
       WHERE id = $1 AND user_id = $2
       FOR UPDATE`,
      [Number(addressId), userId]
    );

    if (addressResult.rowCount === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "آدرس پیدا نشد یا متعلق به شما نیست",
      });
    }

    const address = addressResult.rows[0];

    // دریافت محصولات و قفل کردن رکوردها
   const productsResult = await client.query(
  `SELECT
     p.id,
     p.name,
     p.price,
     p.stock,
     p.images,
     pd.discounted_price,
     COALESCE(pd.discounted_price, p.price) AS final_price
   FROM products p
   
LEFT JOIN LATERAL (
  SELECT
    selected.discounted_price
  FROM (
    -- اولویت اول: تخفیف جشنواره
    SELECT
      CASE
        WHEN cpd.discount_type = 'percent' THEN
          GREATEST(
            0,
            ROUND(p.price - (p.price * cpd.discount_value / 100))
          )
        WHEN cpd.discount_type = 'fixed' THEN
          GREATEST(0, ROUND(p.price - cpd.discount_value))
      END AS discounted_price,
      1 AS priority,
      dc.created_at
    FROM campaign_product_discounts cpd
    JOIN discount_campaigns dc
      ON dc.id = cpd.campaign_id
    WHERE cpd.product_id = p.id
      AND dc.is_active = TRUE
      AND (dc.starts_at IS NULL OR dc.starts_at <= NOW())
      AND (dc.ends_at IS NULL OR dc.ends_at >= NOW())

    UNION ALL

    -- اولویت دوم: تخفیف عادی محصول
SELECT
  CASE
    WHEN d.discount_type = 'percent'
         AND d.discount_value > 0
         AND d.discount_value <= 100 THEN
      GREATEST(
        0,
        ROUND(p.price - (p.price * d.discount_value / 100))
      )

    WHEN d.discount_type = 'fixed'
         AND d.discount_value > 0 THEN
      GREATEST(0, ROUND(p.price - d.discount_value))
  END AS discounted_price,
      2 AS priority,
      d.created_at
    FROM product_discounts d
    LEFT JOIN discount_campaigns dc
      ON dc.id = d.campaign_id
    WHERE d.product_id = p.id
      AND d.is_active = TRUE
      AND (d.starts_at IS NULL OR d.starts_at <= NOW())
      AND (d.ends_at IS NULL OR d.ends_at >= NOW())
      AND (
        d.campaign_id IS NULL
        OR (
          dc.id IS NOT NULL
          AND dc.is_active = TRUE
          AND (dc.starts_at IS NULL OR dc.starts_at <= NOW())
          AND (dc.ends_at IS NULL OR dc.ends_at >= NOW())
        )
      )
  ) selected
  ORDER BY
    selected.priority ASC,
    selected.created_at DESC
  LIMIT 1
) pd ON TRUE
   WHERE p.id = ANY($1::integer[])
     AND p.is_active = TRUE
   ORDER BY p.id
   FOR UPDATE OF p`,
  [productIds]
);

    if (productsResult.rowCount !== productIds.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "یکی از محصولات وجود ندارد یا غیرفعال شده است",
      });
    }

    const productsMap = new Map(
      productsResult.rows.map((product) => [
        Number(product.id),
        product,
      ])
    );

    // دریافت تنوع‌ها و قفل کردن رکوردهای آن‌ها
    const variantsResult = await client.query(
      `SELECT
        id,
        product_id,
        color,
        size,
        stock,
        is_active
       FROM product_variants
       WHERE id = ANY($1::bigint[])
         AND product_id = ANY($2::integer[])
         AND is_active = TRUE
       ORDER BY id
       FOR UPDATE`,
      [variantIds, productIds]
    );

    if (variantsResult.rowCount !== variantIds.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "یکی از تنوع‌های انتخاب‌شده معتبر نیست یا غیرفعال شده است",
      });
    }

    const variantsMap = new Map(
      variantsResult.rows.map((variant) => [
        Number(variant.id),
        variant,
      ])
    );

    // محاسبه قیمت واقعی و بررسی موجودی تنوع‌ها
    let subtotal = 0n;
    const orderItems = [];

    for (const [productId, productVariants] of variantsByProduct) {
      const product = productsMap.get(productId);

         const price = BigInt(product.final_price ?? product.price);
         
      if (price < 0n) {
        throw new Error("Invalid product price");
      }

      // دریافت تصویر اول محصول
      const firstImage = Array.isArray(product.images)
        ? product.images[0]
        : null;

      const productImage =
        typeof firstImage === "string"
          ? firstImage
          : firstImage?.url || firstImage?.src || null;

      // بررسی هر تنوع انتخاب‌شده
      for (const [variantId, quantity] of productVariants) {
        const variant = variantsMap.get(variantId);

        // اطمینان از تعلق تنوع به محصول انتخاب‌شده
        if (
          !variant ||
          Number(variant.product_id) !== productId ||
          variant.is_active !== true
        ) {
          await client.query("ROLLBACK");

          return res.status(400).json({
            success: false,
            message: "تنوع انتخاب‌شده متعلق به این محصول نیست",
          });
        }

        // بررسی موجودی همان رنگ و سایز
        if (Number(variant.stock) < quantity) {
          await client.query("ROLLBACK");

          return res.status(409).json({
            success: false,
            message: `موجودی رنگ ${variant.color} و سایز ${variant.size} از محصول «${product.name}» کافی نیست`,
          });
        }

        const totalPrice = price * BigInt(quantity);

        subtotal += totalPrice;

        orderItems.push({
          productId,
          variantId,
          name: product.name,
          image: productImage,
          productVariant: [variant.color, variant.size]
            .filter(Boolean)
            .join(" - "),
          quantity,
          unitPrice: price.toString(),
          totalPrice: totalPrice.toString(),
        });
      }
    }

    // محدودیت ستون‌های NUMERIC(12,2)
    const maxAmount = 9999999999n;

    if (subtotal > maxAmount) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "مبلغ سفارش بیش از حد مجاز است",
      });
    }

    // هزینه ارسال و تخفیف
     // دریافت تنظیمات ارسال از دیتابیس
const shippingSettingsResult = await client.query(`
  SELECT is_active, min_order_amount, shipping_cost
  FROM shipping_discount_settings
  WHERE id = 1
  LIMIT 1
`);

const shippingSettings = shippingSettingsResult.rows[0];

if (!shippingSettings) {
  throw new Error("تنظیمات ارسال در دیتابیس ثبت نشده است");
}

// تبدیل مبالغ به تومان صحیح
const minOrderAmount = BigInt(
  Math.round(Number(shippingSettings.min_order_amount))
);

const normalShippingCost = BigInt(
  Math.round(Number(shippingSettings.shipping_cost))
);

// حداقل مبلغ ارسال رایگان بر اساس مبلغ محصولات، قبل از کوپن
const hasFreeShipping =
  shippingSettings.is_active === true &&
  subtotal >= minOrderAmount;

// محاسبه هزینه ارسال
const shippingCost = hasFreeShipping
  ? 0n
  : normalShippingCost;


let discountAmount = 0n;
let appliedCouponCode = null;

if (couponCode) {
  const normalizedCode = normalizeCouponCode(couponCode);

  if (!normalizedCode) {
    await client.query("ROLLBACK");
    return res.status(400).json({
      success: false,
      message: "کد تخفیف معتبر نیست"
    });
  }

const couponResult = await client.query(
  `SELECT *
   FROM discount_coupons
   WHERE code = $1
     AND is_active = TRUE
     AND (starts_at IS NULL OR starts_at <= NOW())
     AND (ends_at IS NULL OR ends_at >= NOW())
   FOR UPDATE`,
  [normalizedCode]
);

if (!couponResult.rows.length) {
  await client.query("ROLLBACK");
  return res.status(400).json({
    success: false,
    message: "کد تخفیف نامعتبر یا منقضی شده است"
  });
}

const coupon = couponResult.rows[0];

// تعداد سفارش‌هایی که واقعاً پرداخت شده‌اند
const paidOrdersResult = await client.query(
  `SELECT COUNT(*)::INTEGER AS paid_count
   FROM orders
   WHERE coupon_code = $1
     AND payment_status = 'paid'`,
  [coupon.code]
);

const paidOrdersCount = paidOrdersResult.rows[0].paid_count;

// بررسی سقف استفاده فقط بر اساس سفارش‌های پرداخت‌شده
if (
  coupon.usage_limit !== null &&
  paidOrdersCount >= Number(coupon.usage_limit)
) {
  await client.query("ROLLBACK");
  return res.status(400).json({
    success: false,
    message: "ظرفیت استفاده از این کد تخفیف تکمیل شده است"
  });
}


  if (subtotal < BigInt(Math.round(Number(coupon.min_order_amount || 0)))) {
    await client.query("ROLLBACK");
    return res.status(400).json({
      success: false,
      message: "مبلغ سفارش به حداقل مبلغ استفاده از کد تخفیف نرسیده است"
    });
  }

  const discountValue = Number(coupon.discount_value);

if (
  !Number.isFinite(discountValue) ||
  discountValue <= 0
) {
  await client.query("ROLLBACK");
  return res.status(400).json({
    success: false,
    message: "مقدار تخفیف این کد معتبر نیست"
  });
}

if (coupon.discount_type === "percent") {
  if (discountValue > 100) {
    await client.query("ROLLBACK");
    return res.status(400).json({
      success: false,
      message: "درصد تخفیف معتبر نیست"
    });
  }

  // محاسبه درصد با BigInt و بدون تبدیل subtotal به Number
  const [whole, fraction = ""] = String(coupon.discount_value).split(".");
  const precision = 10n;
  const decimalPart = BigInt((fraction + "0".repeat(10)).slice(0, 10));
  const percentageScaled = BigInt(whole) * precision + decimalPart;

 

} else if (coupon.discount_type === "fixed") {
  if (!Number.isSafeInteger(discountValue)) {
    await client.query("ROLLBACK");
    return res.status(400).json({
      success: false,
      message: "مبلغ تخفیف معتبر نیست"
    });
  }

  discountAmount = BigInt(discountValue);

} else {
  await client.query("ROLLBACK");
  return res.status(400).json({
    success: false,
    message: "نوع تخفیف معتبر نیست"
  });
}

// اعمال سقف تخفیف
if (coupon.max_discount_amount !== null) {
  const maxDiscount = BigInt(coupon.max_discount_amount);

  if (maxDiscount < 0n) {
    await client.query("ROLLBACK");
    return res.status(400).json({
      success: false,
      message: "سقف تخفیف معتبر نیست"
    });
  }

  if (discountAmount > maxDiscount) {
    discountAmount = maxDiscount;
  }
}

// تخفیف نباید از مبلغ محصولات بیشتر شود
if (discountAmount > subtotal) {
  discountAmount = subtotal;
}

  if (coupon.max_discount_amount !== null) {
    discountAmount = discountAmount < BigInt(Math.round(Number(coupon.max_discount_amount)))
      ? discountAmount
      : BigInt(Math.round(Number(coupon.max_discount_amount)));
  }

  if (discountAmount > subtotal) {
    discountAmount = subtotal;
  }

  appliedCouponCode = coupon.code;
}

if (
  subtotal < 0n ||
  shippingCost < 0n ||
  discountAmount < 0n ||
  discountAmount > subtotal
) {
  throw new Error("Invalid order calculation");
}

const totalAmount = subtotal + shippingCost - discountAmount;

if (
  totalAmount <= 0n ||
  totalAmount > maxAmount
) {
  await client.query("ROLLBACK");

  return res.status(400).json({
    success: false,
    message: "مبلغ نهایی سفارش معتبر نیست"
  });
}


    // شماره سفارش
    const orderNumber =
      "POSH-" +
      Date.now().toString(36).toUpperCase() +
      crypto.randomBytes(3).toString("hex").toUpperCase();

    const shippingAddress = [
      address.province,
      address.city,
      address.full_address,
      address.plaque ? `پلاک ${address.plaque}` : null,
      address.unit ? `واحد ${address.unit}` : null,
    ]
      .filter(Boolean)
      .join("، ");

    // ایجاد سفارش
    const orderResult = await client.query(
  `INSERT INTO orders (
    order_number,
    user_id,
    address_id,
    recipient_name,
    recipient_phone,
    shipping_address,
    postal_code,
    subtotal,
    shipping_cost,
    discount_amount,
    coupon_code,
    total_amount,
    status,
    payment_status,
    customer_note,
    stock_reserved
  )
  VALUES (
    $1, $2, $3, $4, $5, $6, $7,
    $8, $9, $10, $11, $12, 'pending', 'unpaid', $13, TRUE
  )
  RETURNING *`,
  [
    orderNumber,
    userId,
    Number(addressId),
    address.recipient_name,
    address.recipient_phone,
    shippingAddress,
    address.postal_code,
    subtotal.toString(),
    shippingCost.toString(),
    discountAmount.toString(),
    appliedCouponCode,
    totalAmount.toString(),
    customerNote?.trim() || null,
  ]
);

    const order = orderResult.rows[0];

    // ذخیره اقلام سفارش همراه با شناسه تنوع
    for (const item of orderItems) {
      await client.query(
        `INSERT INTO order_items (
          order_id,
          product_id,
          product_name,
          product_image,
          product_variant,
          product_variant_id,
          quantity,
          unit_price,
          total_price
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
        [
          order.id,
          item.productId,
          item.name,
          item.image,
          item.productVariant,
          item.variantId,
          item.quantity,
          item.unitPrice,
          item.totalPrice,
        ]
      );
    }

   

    // کاهش موجودی هر تنوع
    for (const item of orderItems) {
      const stockResult = await client.query(
        `UPDATE product_variants
         SET stock = stock - $1,
             updated_at = NOW()
         WHERE id = $2
           AND product_id = $3
           AND is_active = TRUE
           AND stock >= $1
         RETURNING id`,
        [item.quantity, item.variantId, item.productId]
      );

      if (stockResult.rowCount === 0) {
        throw new Error("Product variant stock changed during order creation");
      }
    }

    // هماهنگ کردن موجودی کلی محصول با مجموع موجودی تنوع‌های فعال
    await client.query(
      `UPDATE products p
       SET stock = (
         SELECT COALESCE(SUM(pv.stock), 0)
         FROM product_variants pv
         WHERE pv.product_id = p.id
           AND pv.is_active = TRUE
       ),
       updated_at = NOW()
       WHERE p.id = ANY($1::integer[])`,
      [productIds]
    );

    // ایجاد رزرو اولیه پرداخت برای سفارش
    const amountRial = (totalAmount * 10n).toString();

    await client.query(
      `INSERT INTO payment_attempts (
        order_id,
        gateway,
        amount_rial,
        status,
        expires_at
      )
      VALUES ($1, 'zarinpal', $2, 'pending', NOW() + INTERVAL '30 minutes')`,
      [order.id, amountRial]
    );

    // ثبت اولین وضعیت سفارش
    await client.query(
      `INSERT INTO order_status_history (
        order_id,
        old_status,
        new_status,
        note,
        changed_by
      )
      VALUES ($1, NULL, 'pending', $2, $3)`,
      [order.id, "سفارش با موفقیت ثبت شد", userId]
    );

    // پایان تراکنش
    await client.query("COMMIT");

    return res.status(201).json({
      success: true,
      message: "سفارش با موفقیت ثبت شد",

      order: {
        id: order.id,
        orderNumber: order.order_number,
        subtotal: order.subtotal,
        shippingCost: order.shipping_cost,
        discountAmount: order.discount_amount,
        totalAmount: order.total_amount,
        status: order.status,
        paymentStatus: order.payment_status,
        createdAt: order.created_at,
      },

      items: orderItems,
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Create order error:", error);

    return res.status(500).json({
      success: false,
      message: "ثبت سفارش با خطا مواجه شد",
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});




app.get("/api/orders/my", authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(
      `
      SELECT
        o.id,
        o.order_number,
        o.user_id,
        o.recipient_name,
        o.recipient_phone,
        o.shipping_address,
        o.postal_code,
        o.subtotal,
        o.shipping_cost,
        o.discount_amount,
        o.total_amount,
        o.status,
        o.payment_status,
        o.created_at,
        COALESCE(
          json_agg(
            json_build_object(
              'id', oi.id,
              'productId', oi.product_id,
              'name', oi.product_name,
              'image', oi.product_image,
              'productVariant', oi.product_variant,
              'quantity', oi.quantity,
              'unitPrice', oi.unit_price,
              'totalPrice', oi.total_price
            )
          ) FILTER (WHERE oi.id IS NOT NULL),
          '[]'::json
        ) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC
      `,
      [req.user.id]
    );

    return res.status(200).json({
      success: true,
      orders: result.rows,
    });
  } catch (error) {
    console.error("Get my orders error:", error);

    return res.status(500).json({
      success: false,
      message: "دریافت سفارش‌ها با خطا مواجه شد.",
    });
  }
});




// ========================================
// فروش امروز داشبورد مدیریت بر اساس ساعت ایران
// GET /api/admin/dashboard/today-sales
// ========================================
app.get(
  "/api/admin/dashboard/today-sales",
  authenticateAdminToken,
  requirePermission("orders.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          COALESCE(SUM(o.total_amount), 0) AS today_sales
        FROM orders o
        WHERE o.payment_status = 'paid'
          AND o.status <> 'cancelled'
          AND EXISTS (
            SELECT 1
            FROM payment_attempts pa
            WHERE pa.order_id = o.id
              AND pa.status = 'paid'
              AND pa.verified_at >= (
                date_trunc(
                  'day',
                  NOW() AT TIME ZONE 'Asia/Tehran'
                ) AT TIME ZONE 'Asia/Tehran'
              )
              AND pa.verified_at < (
                (
                  date_trunc(
                    'day',
                    NOW() AT TIME ZONE 'Asia/Tehran'
                  ) + INTERVAL '1 day'
                ) AT TIME ZONE 'Asia/Tehran'
              )
          )
      `);

      return res.status(200).json({
        success: true,
        todaySales: result.rows[0].today_sales,
      });
    } catch (error) {
      console.error("Get dashboard today sales error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت فروش امروز",
      });
    }
  }
);



 // ========================================
 // تعداد سفارش‌های جدید داشبورد مدیریت
 // ========================================

app.get(
  "/api/admin/dashboard/new-orders",
  authenticateAdminToken,
  requirePermission("orders.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT COUNT(*)::INTEGER AS new_orders
FROM orders
WHERE status = 'pending'
  AND status <> 'cancelled';
      `);

      return res.status(200).json({
        success: true,
        newOrders: result.rows[0].new_orders,
      });
    } catch (error) {
      console.error("Get dashboard new orders error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت تعداد سفارش‌های جدید",
      });
    }
  }
);


// ========================================
// آمار محصولات داشبورد مدیریت
// GET /api/admin/dashboard/product-stats
// ========================================

app.get(
  "/api/admin/dashboard/product-stats",
  authenticateAdminToken,
  requirePermission("inventory.view_alerts"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        WITH product_stock_stats AS (
          SELECT
            p.id,
            p.stock,
            COUNT(v.id) FILTER (
              WHERE v.is_active = true
            ) AS active_variants,

            COUNT(v.id) FILTER (
              WHERE v.is_active = true
                AND COALESCE(v.stock, 0) = 0
            ) AS out_of_stock_variants

          FROM products p
          LEFT JOIN product_variants v
            ON v.product_id = p.id
          WHERE p.is_active = true
          GROUP BY p.id, p.stock
        )

        SELECT
          COUNT(*)::INTEGER AS total_products,

          COUNT(*) FILTER (
            WHERE
              (
                active_variants > 0
                AND out_of_stock_variants = active_variants
              )
              OR
              (
                active_variants = 0
                AND COALESCE(stock, 0) = 0
              )
          )::INTEGER AS out_of_stock_products,

          COALESCE(
            SUM(out_of_stock_variants), 0
          )::INTEGER AS out_of_stock_variants

        FROM product_stock_stats
      `);

      return res.status(200).json({
        success: true,
        totalProducts: result.rows[0].total_products,
        outOfStockProducts: result.rows[0].out_of_stock_products,
        outOfStockVariants: result.rows[0].out_of_stock_variants,
      });
    } catch (error) {
      console.error("Get dashboard product stats error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت آمار محصولات",
      });
    }
  }
);


// ========================================
// دریافت، جست‌وجو و فیلتر سفارش‌ها برای پنل مدیریت
// ========================================

app.get("/api/admin/orders", authenticateAdminToken, requirePermission("orders.view"),
  async (req, res) => {
    try {
      const {
        search,
        status,
        paymentStatus,
        dateFrom,
        dateTo,
        minAmount,
        maxAmount,
        sort = "newest",
      } = req.query;

      // تنظیم صفحه‌بندی
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 10);

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1 ||
        limit > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "شماره صفحه یا تعداد سفارش‌ها نامعتبر است",
        });
      }

      // وضعیت‌های مجاز
      const allowedStatuses = [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];

      const allowedPaymentStatuses = [
        "unpaid",
        "paid",
        "failed",
        "refunded",
      ];

      if (status && !allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "فیلتر وضعیت سفارش نامعتبر است",
        });
      }

      if (
        paymentStatus &&
        !allowedPaymentStatuses.includes(paymentStatus)
      ) {
        return res.status(400).json({
          success: false,
          message: "فیلتر وضعیت پرداخت نامعتبر است",
        });
      }

      // بررسی تاریخ با فرمت YYYY-MM-DD
      function isValidDate(value) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
          return false;
        }

        const date = new Date(`${value}T00:00:00.000Z`);

        return (
          !Number.isNaN(date.getTime()) &&
          date.toISOString().slice(0, 10) === value
        );
      }

      if (
        (dateFrom && !isValidDate(dateFrom)) ||
        (dateTo && !isValidDate(dateTo))
      ) {
        return res.status(400).json({
          success: false,
          message: "فرمت تاریخ نامعتبر است. فرمت صحیح YYYY-MM-DD است",
        });
      }

      if (dateFrom && dateTo && dateFrom > dateTo) {
        return res.status(400).json({
          success: false,
          message: "تاریخ شروع نمی‌تواند بعد از تاریخ پایان باشد",
        });
      }

      // بررسی مبلغ‌ها
      function isValidAmount(value) {
        return /^\d+(\.\d{1,2})?$/.test(value);
      }

      if (
        (minAmount !== undefined && !isValidAmount(minAmount)) ||
        (maxAmount !== undefined && !isValidAmount(maxAmount))
      ) {
        return res.status(400).json({
          success: false,
          message: "مبلغ واردشده معتبر نیست",
        });
      }

      if (
        minAmount !== undefined &&
        maxAmount !== undefined &&
        Number(minAmount) > Number(maxAmount)
      ) {
        return res.status(400).json({
          success: false,
          message: "حداقل مبلغ نمی‌تواند بیشتر از حداکثر مبلغ باشد",
        });
      }

      // مرتب‌سازی مجاز
      const sortOptions = {
        newest: "o.created_at DESC",
        oldest: "o.created_at ASC",
        amount_high: "o.total_amount DESC",
        amount_low: "o.total_amount ASC",
      };

      if (!sortOptions[sort]) {
        return res.status(400).json({
          success: false,
          message: "نوع مرتب‌سازی نامعتبر است",
        });
      }

      // ساخت شروط جست‌وجو و فیلتر
      const conditions = [];
      const values = [];

      function addCondition(sql, value) {
        values.push(value);
        conditions.push(
          sql.replace("?", `$${values.length}`)
        );
      }

      // جست‌وجو در شماره سفارش، نام و شماره موبایل
      if (search && search.trim()) {
        const searchValue = `%${search.trim()}%`;

        values.push(searchValue);
        const index = values.length;

        conditions.push(`
          (
            o.order_number ILIKE $${index}
            OR o.recipient_name ILIKE $${index}
            OR o.recipient_phone ILIKE $${index}
            OR CONCAT_WS(' ', u.first_name, u.last_name) ILIKE $${index}
            OR u.phone ILIKE $${index}
          )
        `);
      }

      // فیلتر وضعیت سفارش
      if (status) {
        addCondition("o.status = ?", status);
      }

      // فیلتر وضعیت پرداخت
      if (paymentStatus) {
        addCondition("o.payment_status = ?", paymentStatus);
      }

      // فیلتر تاریخ شروع
      if (dateFrom) {
        addCondition("o.created_at >= ?::date", dateFrom);
      }

      // فیلتر تاریخ پایان
      if (dateTo) {
        addCondition(
          "o.created_at < (?::date + INTERVAL '1 day')",
          dateTo
        );
      }

      // فیلتر حداقل مبلغ
      if (minAmount !== undefined) {
        addCondition("o.total_amount >= ?::numeric", minAmount);
      }

      // فیلتر حداکثر مبلغ
      if (maxAmount !== undefined) {
        addCondition("o.total_amount <= ?::numeric", maxAmount);
      }

      const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      // دریافت تعداد کل سفارش‌های مطابق فیلترها
      const countResult = await pool.query(
        `
        SELECT COUNT(*) AS total
        FROM orders o
        LEFT JOIN users u ON u.id = o.user_id
        ${whereClause}
        `,
        values
      );

      const total = Number(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limit);
      const offset = (page - 1) * limit;

      // دریافت سفارش‌ها
      const result = await pool.query(
        `
        SELECT
          o.id,
          o.order_number,
          o.user_id,
          o.address_id,
          o.recipient_name,
          o.recipient_phone,
          o.subtotal,
          o.shipping_cost,
          o.discount_amount,
          o.total_amount,
          o.payment_status,
          o.status,
          o.stock_reserved,
          o.created_at,
          o.updated_at,

          u.first_name,
          u.last_name,
          u.phone,


          a.province,
          a.city,
          a.full_address,
          a.plaque,
          a.unit,
          a.postal_code


        FROM orders o

        LEFT JOIN users u
          ON u.id = o.user_id

        LEFT JOIN addresses a
          ON a.id = o.address_id

        ${whereClause}

        ORDER BY ${sortOptions[sort]}

        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
        `,
        [...values, limit, offset]
      );

      return res.status(200).json({
        success: true,
        count: result.rowCount,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNextPage: page < totalPages,
          hasPreviousPage: page > 1,
        },
        orders: result.rows,
      });

    } catch (error) {
      console.error("خطا در دریافت سفارش‌های مدیریت:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت سفارش‌ها",
      });
    }
  }
);


app.get(
  "/api/admin/dashboard/analytics",
  authenticateAdminToken,
  requirePermission("orders.view"),
  async (req, res) => {
    try {
      const allowedRanges = {
        today: {
          start: "0 days",
          bucket: "day",
          step: "1 day",
        },
        "7d": {
          start: "6 days",
          bucket: "day",
          step: "1 day",
        },
        "30d": {
          start: "29 days",
          bucket: "day",
          step: "1 day",
        },
        "3m": {
          start: "3 months",
          bucket: "week",
          step: "1 week",
        },
        "6m": {
          start: "6 months",
          bucket: "week",
          step: "1 week",
        },
        "1y": {
          start: "1 year",
          bucket: "month",
          step: "1 month",
        },
      };

      const range = req.query.range || "7d";
      const config = allowedRanges[range];

      if (!config) {
        return res.status(400).json({
          success: false,
          message: "بازه زمانی نامعتبر است",
        });
      }

      const query = `
        WITH bounds AS (
          SELECT
            date_trunc(
              'day',
              NOW() AT TIME ZONE 'Asia/Tehran'
            ) - INTERVAL '${config.start}' AS start_local,
            NOW() AT TIME ZONE 'Asia/Tehran' AS end_local
        ),

        paid_orders AS (
          SELECT
            o.id,
            o.total_amount,
            MIN(pa.verified_at) AS paid_at
          FROM orders o
          INNER JOIN payment_attempts pa
            ON pa.order_id = o.id
          CROSS JOIN bounds b
          WHERE
            pa.status = 'paid'
            AND pa.verified_at IS NOT NULL
            AND o.payment_status = 'paid'
            AND o.status <> 'cancelled'
            AND pa.verified_at >= (
              b.start_local AT TIME ZONE 'Asia/Tehran'
            )
            AND pa.verified_at <= (
              b.end_local AT TIME ZONE 'Asia/Tehran'
            )
          GROUP BY o.id, o.total_amount
        ),

        order_stats AS (
          SELECT
            COUNT(*)::INTEGER AS total_orders,
            COUNT(*) FILTER (
              WHERE status = 'cancelled'
            )::INTEGER AS cancelled_orders
          FROM orders o
          CROSS JOIN bounds b
          WHERE
            o.created_at >= (
              b.start_local AT TIME ZONE 'Asia/Tehran'
            )
            AND o.created_at <= (
              b.end_local AT TIME ZONE 'Asia/Tehran'
            )
        ),

        sales_stats AS (
          SELECT
            COALESCE(SUM(total_amount), 0) AS total_sales,
            COUNT(*)::INTEGER AS paid_orders_count,
            COALESCE(AVG(total_amount), 0) AS average_order_amount
          FROM paid_orders
        ),

        chart_series AS (
          SELECT generate_series(
            date_trunc('${config.bucket}', start_local),
            date_trunc('${config.bucket}', end_local),
            INTERVAL '${config.step}'
          ) AS bucket
          FROM bounds
        ),

        sales_chart AS (
          SELECT
            date_trunc(
              '${config.bucket}',
              paid_at AT TIME ZONE 'Asia/Tehran'
            ) AS bucket,
            SUM(total_amount) AS sales
          FROM paid_orders
          GROUP BY 1
        ),

        orders_chart AS (
          SELECT
            date_trunc(
              '${config.bucket}',
              o.created_at AT TIME ZONE 'Asia/Tehran'
            ) AS bucket,
            COUNT(*)::INTEGER AS orders_count
          FROM orders o
          CROSS JOIN bounds b
          WHERE
            o.created_at >= (
              b.start_local AT TIME ZONE 'Asia/Tehran'
            )
            AND o.created_at <= (
              b.end_local AT TIME ZONE 'Asia/Tehran'
            )
          GROUP BY 1
        )

        SELECT
          (SELECT total_orders FROM order_stats) AS total_orders,
          (SELECT cancelled_orders FROM order_stats) AS cancelled_orders,
          (SELECT total_sales FROM sales_stats) AS total_sales,
          (SELECT paid_orders_count FROM sales_stats) AS paid_orders,
          (SELECT average_order_amount FROM sales_stats) AS average_order_amount,

          COALESCE(
            (
              SELECT json_agg(
                json_build_object(
                  'date',
                  CASE
                    WHEN '${config.bucket}' = 'month'
                      THEN to_char(cs.bucket, 'YYYY-MM')
                    ELSE to_char(cs.bucket, 'YYYY-MM-DD')
                  END,
                  'sales', COALESCE(sc.sales, 0),
                  'orders', COALESCE(oc.orders_count, 0)
                )
                ORDER BY cs.bucket
              )
              FROM chart_series cs
              LEFT JOIN sales_chart sc ON sc.bucket = cs.bucket
              LEFT JOIN orders_chart oc ON oc.bucket = cs.bucket
            ),
            '[]'::json
          ) AS chart
      `;

      const result = await pool.query(query);
      const stats = result.rows[0];

      return res.status(200).json({
        success: true,
        range,
        totalSales: Number(stats.total_sales),
        totalOrders: stats.total_orders,
        paidOrders: stats.paid_orders,
        cancelledOrders: stats.cancelled_orders,
        averageOrderAmount: Number(stats.average_order_amount),
        chart: stats.chart,
      });
    } catch (error) {
      console.error("Get dashboard analytics error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت گزارش‌های تحلیلی",
      });
    }
  }
);


// دریافت جزئیات یک سفارش توسط مدیر
app.get("/api/admin/orders/:id", authenticateAdminToken, requirePermission("orders.view"),
  async (req, res) => {
    try {
      const orderId = req.params.id;

      // اعتبارسنجی شناسه سفارش
      if (!/^[1-9]\d*$/.test(orderId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه سفارش نامعتبر است",
        });
      }

      // دریافت اطلاعات سفارش و اقلام آن
      const orderResult = await pool.query(
        `
        SELECT
          o.id,
          o.order_number,
          o.user_id,
          o.recipient_name,
          o.recipient_phone,
          o.shipping_address,
          o.postal_code,
          o.subtotal,
          o.shipping_cost,
          o.discount_amount,
          o.total_amount,
          o.status,
          o.payment_status,
          o.refund_status,
          o.refund_amount,
          o.refunded_at,
          o.stock_reserved,
          o.created_at,
          o.updated_at,

          COALESCE(
            json_agg(
              json_build_object(
                'id', oi.id,
                'productId', oi.product_id,
                'name', oi.product_name,
                'image', oi.product_image,
                'productVariant', oi.product_variant,
                'quantity', oi.quantity,
                'unitPrice', oi.unit_price,
                'totalPrice', oi.total_price
              )
            ) FILTER (WHERE oi.id IS NOT NULL),
            '[]'::json
          ) AS items

        FROM orders o
        LEFT JOIN order_items oi ON oi.order_id = o.id

        WHERE o.id = $1

        GROUP BY o.id
        `,
        [orderId]
      );

      if (orderResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "سفارش موردنظر پیدا نشد",
        });
      }

      const order = orderResult.rows[0];

      // دریافت سوابق پرداخت سفارش
      const paymentsResult = await pool.query(
        `
        SELECT
          id,
          gateway,
          authority,
          amount_rial,
          status,
          expires_at,
          verified_at,
          created_at,
          updated_at
        FROM payment_attempts
        WHERE order_id = $1
        ORDER BY created_at DESC
        `,
        [orderId]
      );

      return res.status(200).json({
        success: true,
        order: {
          ...order,
          payments: paymentsResult.rows,
        },
      });

    } catch (error) {
      console.error("خطا در دریافت جزئیات سفارش:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت جزئیات سفارش",
      });
    }
  }
);



app.patch(
  "/api/admin/orders/:id/status",
  authenticateAdminToken,
  requirePermission("orders.change_status"), adminWriteLimiter,
  async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
      const orderId = req.params.id;
      const { status, note } = req.body;

      // اعتبارسنجی شناسه سفارش
      if (!/^[1-9]\d*$/.test(orderId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه سفارش نامعتبر است",
        });
      }

      // وضعیت‌های معتبر
      const allowedStatuses = [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];

      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "وضعیت انتخاب‌شده معتبر نیست",
        });
      }

      // اعتبارسنجی یادداشت
      if (
        note !== undefined &&
        note !== null &&
        (typeof note !== "string" || note.length > 1000)
      ) {
        return res.status(400).json({
          success: false,
          message: "یادداشت باید متن و حداکثر ۱۰۰۰ کاراکتر باشد",
        });
      }

      await client.query("BEGIN");
      transactionStarted = true;

      // دریافت سفارش و قفل کردن آن برای جلوگیری از تغییر هم‌زمان
      const orderResult = await client.query(
        `SELECT
           id,
           order_number,
           status,
           payment_status,
           stock_reserved
         FROM orders
         WHERE id = $1
         FOR UPDATE`,
        [orderId]
      );

      if (orderResult.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "سفارش موردنظر پیدا نشد",
        });
      }

      const order = orderResult.rows[0];
      const oldStatus = order.status;

      // ترتیب مجاز تغییر وضعیت سفارش
      const allowedTransitions = {
        pending: ["processing", "cancelled"],
        processing: ["shipped", "cancelled"],
        shipped: ["delivered"],
        delivered: [],
        cancelled: [],
      };

      // بررسی مجاز بودن تغییر وضعیت
      if (!allowedTransitions[oldStatus]?.includes(status)) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message:
            "تغییر وضعیت انتخاب‌شده مجاز نیست. مراحل سفارش باید به‌ترتیب طی شوند.",
        });
      }

      // آماده‌سازی، ارسال و تحویل فقط برای سفارش پرداخت‌شده
      if (
        ["processing", "shipped", "delivered"].includes(status) &&
        order.payment_status !== "paid"
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(400).json({
          success: false,
          message: "برای تغییر این وضعیت، ابتدا باید پرداخت سفارش تأیید شود",
        });
      }

     // لغو سفارش و آزادسازی موجودی رزروشده
// برای سفارش‌های پرداخت‌شده و پرداخت‌نشده
if (status === "cancelled" && order.stock_reserved) {
  await restoreOrderStock(client, orderId);
}

      // به‌روزرسانی وضعیت سفارش
      const updatedOrder = await client.query(
        `UPDATE orders
         SET status = $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING
           id,
           order_number,
           status,
           payment_status,
           stock_reserved,
           updated_at`,
        [status, orderId]
      );

      // ثبت تاریخچه تغییر وضعیت
      await client.query(
        `INSERT INTO order_status_history (
           order_id,
           old_status,
           new_status,
           note,
           changed_by_admin_id
         )
         VALUES ($1, $2, $3, $4, $5)`,
        [
          orderId,
          oldStatus,
          status,
          note?.trim() || null,
          req.user.id,
        ]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        message: "وضعیت سفارش با موفقیت تغییر کرد",
        order: updatedOrder.rows[0],
      });
    } catch (error) {
      if (transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("خطا در تغییر وضعیت سفارش:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در تغییر وضعیت سفارش",
      });
    } finally {
      client.release();
    }
  }
);



// ========================================
// ثبت بازپرداخت سفارش توسط مدیر
// PATCH /api/admin/orders/:id/refund
// ========================================

app.patch(
  "/api/admin/orders/:id/refund",
  authenticateAdminToken,
  requirePermission("orders.change_status"), adminWriteLimiter,
  async (req, res) => {
    const client = await pool.connect();
    let transactionStarted = false;

    try {
      const orderId = req.params.id;

      if (!/^[1-9]\d*$/.test(orderId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه سفارش نامعتبر است",
        });
      }

      await client.query("BEGIN");
      transactionStarted = true;

      // قفل سفارش برای جلوگیری از ثبت هم‌زمان یا تکراری
      const orderResult = await client.query(
        `SELECT
           id,
           status,
           payment_status,
           refund_status,
           refund_amount
         FROM orders
         WHERE id = $1
         FOR UPDATE`,
        [orderId]
      );

      if (orderResult.rowCount === 0) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(404).json({
          success: false,
          message: "سفارش موردنظر پیدا نشد",
        });
      }

      const order = orderResult.rows[0];

      // فقط سفارش لغوشده و پرداخت‌شده که بازپرداختش در انتظار است
      if (
        order.status !== "cancelled" ||
        order.payment_status !== "paid" ||
        order.refund_status !== "pending"
      ) {
        await client.query("ROLLBACK");
        transactionStarted = false;

        return res.status(409).json({
          success: false,
          message: "این سفارش شرایط ثبت بازپرداخت را ندارد یا قبلاً ثبت شده است",
        });
      }

      const result = await client.query(
        `UPDATE orders
         SET refund_status = 'refunded',
             payment_status = 'refunded',
             refunded_at = NOW(),
             updated_at = NOW()
         WHERE id = $1
           AND status = 'cancelled'
           AND payment_status = 'paid'
           AND refund_status = 'pending'
         RETURNING
           id,
           payment_status,
           refund_status,
           refund_amount,
           refunded_at`,
        [orderId]
      );

      if (result.rowCount === 0) {
        throw new Error("ثبت بازپرداخت انجام نشد");
      }

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(200).json({
        success: true,
        message: "بازپرداخت با موفقیت ثبت شد",
        order: result.rows[0],
      });

    } catch (error) {
      if (transactionStarted) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("خطا در ثبت بازپرداخت سفارش:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در ثبت بازپرداخت",
      });

    } finally {
      client.release();
    }
  }
);



// دریافت تاریخچه تغییرات یک سفارش توسط مدیر
app.get(
  "/api/admin/orders/:id/history",
  authenticateAdminToken, requirePermission("orders.view"), async (req, res) => {
    try {
      const orderId = req.params.id;

      // اعتبارسنجی شناسه سفارش
      if (!/^[1-9]\d*$/.test(orderId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه سفارش نامعتبر است",
        });
      }

      // بررسی وجود سفارش
      const orderResult = await pool.query(
        `
        SELECT id, order_number
        FROM orders
        WHERE id = $1
        `,
        [orderId]
      );

      if (orderResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "سفارش موردنظر پیدا نشد",
        });
      }

      // دریافت تاریخچه تغییر وضعیت
      const historyResult = await pool.query(
        `
        SELECT
          h.id,
          h.order_id,
          h.old_status,
          h.new_status,
          h.note,
          h.changed_by,
          h.changed_by_admin_id,
          h.created_at,

          u.first_name AS customer_first_name,
          u.last_name AS customer_last_name,
          au.username AS admin_username,
          au.full_name AS admin_full_name

        FROM order_status_history h

        LEFT JOIN users u
          ON u.id = h.changed_by

        LEFT JOIN admin_users au
          ON au.id = h.changed_by_admin_id

        WHERE h.order_id = $1

        ORDER BY h.created_at DESC, h.id DESC
        `,
        [orderId]
      );

      return res.status(200).json({
        success: true,
        order: orderResult.rows[0],
        count: historyResult.rowCount,
        history: historyResult.rows,
      });

    } catch (error) {
      console.error("خطا در دریافت تاریخچه سفارش:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت تاریخچه سفارش",
      });
    }
  }
);



app.get("/api/admin/customers", authenticateAdminToken, requirePermission("customers.view"), async (req, res) => {
    try {
      const {
        search = "",
        status = "all",
        orderFilter = "all",
        sort = "newest",
        page = "1",
        limit = "10",
      } = req.query;

      const pageNumber = Number(page);
      const limitNumber = Number(limit);

      // اعتبارسنجی صفحه‌بندی
      if (
        !Number.isInteger(pageNumber) ||
        pageNumber < 1 ||
        !Number.isInteger(limitNumber) ||
        limitNumber < 1 ||
        limitNumber > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "شماره صفحه یا تعداد نتایج نامعتبر است",
        });
      }

      // اعتبارسنجی جست‌وجو
      if (typeof search !== "string" || search.length > 100) {
        return res.status(400).json({
          success: false,
          message: "عبارت جست‌وجو نامعتبر است",
        });
      }

      // اعتبارسنجی فیلتر وضعیت حساب
      if (!["all", "active", "inactive"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "فیلتر وضعیت حساب نامعتبر است",
        });
      }

      // اعتبارسنجی فیلتر سفارش
      if (!["all", "with_orders", "without_orders"].includes(orderFilter)) {
        return res.status(400).json({
          success: false,
          message: "فیلتر سفارش نامعتبر است",
        });
      }

      // اعتبارسنجی مرتب‌سازی
      const sortOptions = {
        newest: "u.created_at DESC, u.id DESC",
        oldest: "u.created_at ASC, u.id ASC",
        highest_spending: "total_spent DESC, u.id DESC",
      };

      if (!sortOptions[sort]) {
        return res.status(400).json({
          success: false,
          message: "نوع مرتب‌سازی نامعتبر است",
        });
      }

      const conditions = [];
      const values = [];

      // جست‌وجو در نام، نام خانوادگی و شماره موبایل
      const searchTerm = search.trim();

      if (searchTerm) {
        values.push(`%${searchTerm}%`);
        conditions.push(`
          (
            u.first_name ILIKE $${values.length}
            OR u.last_name ILIKE $${values.length}
            OR u.phone ILIKE $${values.length}
            OR CONCAT_WS(' ', u.first_name, u.last_name) ILIKE $${values.length}
          )
        `);
      }

      // فیلتر وضعیت حساب
      if (status === "active") {
        conditions.push("u.is_active = TRUE");
      } else if (status === "inactive") {
        conditions.push("u.is_active = FALSE");
      }

      // فیلتر مشتریان دارای سفارش یا بدون سفارش
      if (orderFilter === "with_orders") {
        conditions.push(`
          EXISTS (
            SELECT 1
            FROM orders o
            WHERE o.user_id = u.id
          )
        `);
      } else if (orderFilter === "without_orders") {
        conditions.push(`
          NOT EXISTS (
            SELECT 1
            FROM orders o
            WHERE o.user_id = u.id
          )
        `);
      }

      const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      // دریافت تعداد کل مشتریان مطابق فیلترها
      const countResult = await pool.query(
        `
        SELECT COUNT(*) AS total
        FROM users u
        ${whereClause}
        `,
        values
      );

      const total = Number(countResult.rows[0].total);
      const totalPages = Math.ceil(total / limitNumber);
      const offset = (pageNumber - 1) * limitNumber;

      // دریافت فهرست مشتریان
      const result = await pool.query(
        `
        SELECT
          u.id,
          u.first_name,
          u.last_name,
          u.phone,
          u.is_active,
          u.created_at AS registered_at,
          COUNT(o.id)::INTEGER AS total_orders,
          COUNT(o.id) FILTER (
            WHERE o.payment_status = 'paid'
          )::INTEGER AS paid_orders,
          COALESCE(
            SUM(o.total_amount) FILTER (
              WHERE o.payment_status = 'paid'
            ),
            0
          ) AS total_spent
        FROM users u
        LEFT JOIN orders o ON o.user_id = u.id
        ${whereClause}
        GROUP BY u.id
        ORDER BY ${sortOptions[sort]}
        LIMIT $${values.length + 1}
        OFFSET $${values.length + 2}
        `,
        [...values, limitNumber, offset]
      );

      return res.status(200).json({
        success: true,
        count: result.rowCount,
        pagination: {
          page: pageNumber,
          limit: limitNumber,
          total,
          totalPages,
          hasNextPage: pageNumber < totalPages,
          hasPreviousPage: pageNumber > 1,
        },
        filters: {
          search: searchTerm,
          status,
          orderFilter,
          sort,
        },
        customers: result.rows,
      });
    } catch (error) {
      console.error("خطا در دریافت فهرست مشتریان:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت مشتریان",
      });
    }
  }
);





// دریافت جزئیات یک مشتری توسط مدیر
app.get(
  "/api/admin/customers/:id",
  authenticateAdminToken,
  requirePermission("customers.view"),
  async (req, res) => {
    const customerId = Number(req.params.id);

    if (!Number.isSafeInteger(customerId) || customerId < 1) {
      return res.status(400).json({
        success: false,
        message: "شناسه مشتری نامعتبر است",
      });
    }

    try {
      // دریافت اطلاعات مشتری و آمار سفارش‌ها
      const customerResult = await pool.query(
        `
        SELECT
          u.id,
          u.first_name,
          u.last_name,
          u.phone,
          COUNT(o.id)::INTEGER AS total_orders,
          COUNT(o.id) FILTER (
            WHERE o.payment_status = 'paid'
          )::INTEGER AS paid_orders,
          COALESCE(
            SUM(o.total_amount) FILTER (
              WHERE o.payment_status = 'paid'
            ),
            0
          ) AS total_spent,
          MAX(o.created_at) AS last_order_at,
          u.created_at AS registered_at
        FROM users u
        LEFT JOIN orders o ON o.user_id = u.id
        WHERE u.id = $1
        GROUP BY u.id
        `,
        [customerId]
      );

      if (customerResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "مشتری موردنظر پیدا نشد",
        });
      }

      // دریافت آدرس‌های مشتری
      const addressesResult = await pool.query(
        `
        SELECT
          id,
          recipient_name,
          recipient_phone,
          province,
          city,
          postal_code,
          full_address,
          plaque,
          unit,
          is_default
        FROM addresses
        WHERE user_id = $1
        ORDER BY is_default DESC, id DESC
        `,
        [customerId]
      );

      
// دریافت سفارش‌ها و اقلام هر سفارش مشتری
const ordersResult = await pool.query(
  `
  SELECT
    o.id,
    o.order_number,
    o.total_amount,
    o.status,
    o.payment_status,
    o.stock_reserved,
    o.created_at,
    o.updated_at,

    COALESCE(
      (
        SELECT JSON_AGG(
          JSON_BUILD_OBJECT(
            'id', oi.id,
            'product_id', oi.product_id,
            'product_name', oi.product_name,
            'product_image', oi.product_image,
            'product_variant', oi.product_variant,
            'quantity', oi.quantity,
            'unit_price', oi.unit_price,
            'total_price', oi.total_price
          )
          ORDER BY oi.id ASC
        )
        FROM order_items oi
        WHERE oi.order_id = o.id
      ),
      '[]'::JSON
    ) AS items

  FROM orders o
  WHERE o.user_id = $1
  ORDER BY o.created_at DESC, o.id DESC
  `,
  [customerId]
);
     

      return res.status(200).json({
        success: true,
        customer: customerResult.rows[0],
        addresses: addressesResult.rows,
        orders: ordersResult.rows,
      });
    } catch (error) {
      console.error("خطا در دریافت جزئیات مشتری:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت جزئیات مشتری",
      });
    }
  }
);


// مسدودسازی یا فعال‌سازی حساب مشتری توسط مدیر
app.patch(
  "/api/admin/customers/:id/status",
  authenticateAdminToken,
  requirePermission("customers.manage"), adminWriteLimiter,
  async (req, res) => {
    const customerId = Number(req.params.id);
    const { isActive } = req.body;

    if (!Number.isSafeInteger(customerId) || customerId < 1) {
      return res.status(400).json({
        success: false,
        message: "شناسه مشتری نامعتبر است",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "وضعیت حساب باید مشخص شود",
      });
    }

    try {
      const result = await pool.query(
        `
        UPDATE users
        SET is_active = $1,
            updated_at = NOW()
        WHERE id = $2
        RETURNING id, first_name, last_name, phone, is_active
        `,
        [isActive, customerId]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "مشتری موردنظر پیدا نشد",
        });
      }

      return res.status(200).json({
        success: true,
        message: isActive
          ? "حساب مشتری با موفقیت فعال شد"
          : "حساب مشتری با موفقیت مسدود شد",
        customer: result.rows[0],
      });
    } catch (error) {
      console.error("خطا در تغییر وضعیت مشتری:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در تغییر وضعیت حساب مشتری",
      });
    }
  }
);


// ========================================
// مدیریت موجودی محصولات
// ========================================

// دریافت فهرست موجودی محصولات همراه با رنگ و سایز
app.get(
  "/api/admin/inventory",
  authenticateAdminToken,
  requirePermission("inventory.view"),
  async (req, res) => {
    try {
      const search =
        typeof req.query.search === "string"
          ? req.query.search.trim()
          : "";

      const stockStatus = req.query.stockStatus || "all";

      const allowedStatuses = [
        "all",
        "in_stock",
        "low_stock",
        "out_of_stock",
      ];

      if (!allowedStatuses.includes(stockStatus)) {
        return res.status(400).json({
          success: false,
          message: "فیلتر وضعیت موجودی معتبر نیست",
        });
      }

      const page = Math.max(1, parseInteger(req.query.page) || 1);
      const limit = Math.min(
        100,
        Math.max(1, parseInteger(req.query.limit) || 20)
      );

      const offset = (page - 1) * limit;

      const searchPattern = `%${search}%`;

      const filterParams = [
        searchPattern,
        stockStatus,
      ];

      const whereClause = `
        WHERE (
          $1 = '%%'
          OR p.name ILIKE $1
          OR EXISTS (
            SELECT 1
            FROM product_variants sv
            WHERE sv.product_id = p.id
              AND (
                sv.color ILIKE $1
                OR sv.size ILIKE $1
                OR COALESCE(sv.sku, '') ILIKE $1
              )
          )
        )
        AND (
          $2 = 'all'
          OR EXISTS (
            SELECT 1
            FROM product_variants fv
            WHERE fv.product_id = p.id
              AND (
                ($2 = 'out_of_stock' AND fv.stock = 0)
                OR ($2 = 'low_stock' AND fv.stock BETWEEN 1 AND 5)
                OR ($2 = 'in_stock' AND fv.stock > 5)
              )
          )
        )
      `;

      const countResult = await pool.query(
        `
          SELECT COUNT(*)::INTEGER AS total
          FROM products p
          ${whereClause}
        `,
        filterParams
      );

      const result = await pool.query(
        `
          SELECT
            p.id,
            p.name,
            p.images,
            p.is_active,
            p.stock AS legacy_stock,

            CASE
              WHEN COUNT(pv.id) > 0
                THEN COALESCE(SUM(pv.stock), 0)::INTEGER
              ELSE p.stock
            END AS total_stock,

            COALESCE(
              JSON_AGG(
                JSON_BUILD_OBJECT(
                  'id', pv.id,
                  'color', pv.color,
                  'size', pv.size,
                  'sku', pv.sku,
                  'stock', pv.stock,
                  'isActive', pv.is_active
                )
                ORDER BY pv.color, pv.size
              ) FILTER (WHERE pv.id IS NOT NULL),
              '[]'::JSON
            ) AS variants

          FROM products p

          LEFT JOIN product_variants pv
            ON pv.product_id = p.id

          ${whereClause}

          GROUP BY p.id

          ORDER BY p.id DESC

          LIMIT $3 OFFSET $4
        `,
        [...filterParams, limit, offset]
      );

      return res.json({
        success: true,
        products: result.rows,
        pagination: {
          page,
          limit,
          total: countResult.rows[0].total,
          totalPages: Math.ceil(
            countResult.rows[0].total / limit
          ),
        },
      });
    } catch (error) {
      console.error("Get inventory error:", error);

      return res.status(500).json({
        success: false,
        message: "دریافت فهرست موجودی با خطا مواجه شد",
      });
    }
  }
);


// ========================================
// ثبت رنگ و سایز جدید برای محصول
// ========================================

app.post(
  "/api/admin/inventory/variants",
  authenticateAdminToken,
  requirePermission("inventory.create_variant"),
  async (req, res) => {
    let client;

    try {
      const productId = parseInteger(req.body.productId);
      const color =
        typeof req.body.color === "string"
          ? req.body.color.trim()
          : "";

      const size =
        typeof req.body.size === "string"
          ? req.body.size.trim()
          : "";

      const stock = parseInteger(req.body.stock ?? 0);

      const sku =
        typeof req.body.sku === "string"
          ? req.body.sku.trim() || null
          : null;

      if (
        !validId(productId) ||
        !color ||
        !size ||
        stock === null ||
        stock < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات محصول، رنگ، سایز یا موجودی معتبر نیست",
        });
      }

      client = await pool.connect();

      await client.query("BEGIN");

      // قفل محصول برای جلوگیری از تغییر هم‌زمان موجودی
      const productResult = await client.query(
        `
          SELECT id, name
          FROM products
          WHERE id = $1
          FOR UPDATE
        `,
        [productId]
      );

      if (productResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "محصول موردنظر پیدا نشد",
        });
      }

      // ثبت ترکیب رنگ و سایز
      const variantResult = await client.query(
        `
          INSERT INTO product_variants
            (product_id, color, size, sku, stock)
          VALUES
            ($1, $2, $3, $4, $5)
          RETURNING *
        `,
        [productId, color, size, sku, stock]
      );

      const variant = variantResult.rows[0];

      // هماهنگ کردن موجودی کلی محصول با مجموع واریانت‌ها
      await client.query(
        `
          UPDATE products
          SET stock = (
            SELECT COALESCE(SUM(stock), 0)::INTEGER
            FROM product_variants
            WHERE product_id = $1
          ),
          updated_at = NOW()
          WHERE id = $1
        `,
        [productId]
      );

      // اگر واریانت از ابتدا موجودی داشت، سابقه ورود ثبت شود
      if (stock > 0) {
        await client.query(
          `
            INSERT INTO inventory_movements (
              product_id,
              variant_id,
              movement_type,
              quantity_change,
              stock_before,
              stock_after,
              reason,
              created_by_admin_id
            )
            VALUES ($1, $2, 'restock', $3, 0, $3, $4, $5)
          `,
          [
            productId,
            variant.id,
            stock,
            "ثبت اولیه موجودی رنگ و سایز",
            req.user.id,
          ]
        );
      }

      await client.query("COMMIT");

      return res.status(201).json({
        success: true,
        message: "رنگ و سایز جدید با موفقیت ثبت شد",
        variant,
      });

    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "این رنگ و سایز قبلاً برای محصول ثبت شده است",
        });
      }

      console.error("Create product variant error:", error);

      return res.status(500).json({
        success: false,
        message: "ثبت رنگ و سایز با خطا مواجه شد",
      });

    } finally {
      if (client) {
        client.release();
      }
    }
  }
);


// ========================================
// افزایش یا کاهش موجودی یک رنگ و سایز
// ========================================

app.patch(
  "/api/admin/inventory/variants/:variantId/stock",
  authenticateAdminToken,
  async (req, res, next) => {
    const permission =
      req.body.action === "increase"
        ? "inventory.increase_stock"
        : req.body.action === "decrease"
          ? "inventory.decrease_stock"
          : null;

    if (!permission) {
      return res.status(400).json({
        success: false,
        message: "نوع عملیات موجودی معتبر نیست",
      });
    }

    return requirePermission(permission)(req, res, next);
  },
  async (req, res) => {
    let client;

    try {
      const variantId = parseInteger(req.params.variantId);
      const quantity = parseInteger(req.body.quantity);
      const action = req.body.action;

      const reason =
        typeof req.body.reason === "string"
          ? req.body.reason.trim()
          : "";

      if (
        !validId(variantId) ||
        quantity === null ||
        quantity <= 0 ||
        !["increase", "decrease"].includes(action)
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات تغییر موجودی معتبر نیست",
        });
      }

      client = await pool.connect();
      await client.query("BEGIN");

      // دریافت تنوع و قفل کردن ردیف برای جلوگیری از تغییر هم‌زمان
      const variantResult = await client.query(
        `SELECT id, product_id, color, size, stock
         FROM product_variants
         WHERE id = $1
         FOR UPDATE`,
        [variantId]
      );

      if (variantResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "رنگ و سایز موردنظر پیدا نشد",
        });
      }

      const variant = variantResult.rows[0];
      const stockBefore = variant.stock;

      const stockAfter =
        action === "increase"
          ? stockBefore + quantity
          : stockBefore - quantity;

      if (stockAfter < 0) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "موجودی انبار برای این کاهش کافی نیست",
          currentStock: stockBefore,
        });
      }

      // به‌روزرسانی موجودی تنوع
      await client.query(
        `UPDATE product_variants
         SET stock = $1, updated_at = NOW()
         WHERE id = $2`,
        [stockAfter, variantId]
      );

      // به‌روزرسانی مجموع موجودی محصول
      const totalResult = await client.query(
        `UPDATE products
         SET stock = (
           SELECT COALESCE(SUM(stock), 0)::INTEGER
           FROM product_variants
           WHERE product_id = $1
         ),
         updated_at = NOW()
         WHERE id = $1
         RETURNING stock`,
        [variant.product_id]
      );

      // ثبت تاریخچه تغییر موجودی
      await client.query(
        `INSERT INTO inventory_movements (
          product_id,
          variant_id,
          movement_type,
          quantity_change,
          stock_before,
          stock_after,
          reason,
          created_by_admin_id
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          variant.product_id,
          variantId,
          action === "increase" ? "restock" : "manual_decrease",
          action === "increase" ? quantity : -quantity,
          stockBefore,
          stockAfter,
          reason || null,
          req.user.id,
        ]
      );

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "موجودی با موفقیت تغییر کرد",
        variant: {
          id: variantId,
          color: variant.color,
          size: variant.size,
          stockBefore,
          stockAfter,
          totalProductStock: totalResult.rows[0].stock,
        },
      });
    } catch (error) {
      if (client) {
        await client.query("ROLLBACK").catch(() => {});
      }

      console.error("Update inventory stock error:", error);

      return res.status(500).json({
        success: false,
        message: "تغییر موجودی با خطا مواجه شد",
      });
    } finally {
      if (client) {
        client.release();
      }
    }
  }
);


// ========================================
// هشدار کمبود موجودی محصولات
// ========================================

app.get(
  "/api/admin/inventory/alerts",
  authenticateAdminToken,
  requirePermission("inventory.view_alerts"),
  async (req, res) => {
    try {
      const threshold = Math.min(
        1000,
        Math.max(1, parseInteger(req.query.threshold) || 5)
      );

      const result = await pool.query(
        `
          SELECT
            pv.id AS variant_id,
            p.id AS product_id,
            p.name AS product_name,
            pv.color,
            pv.size,
            pv.sku,
            pv.stock,
            CASE
              WHEN pv.stock = 0 THEN 'out_of_stock'
              ELSE 'low_stock'
            END AS status
          FROM product_variants pv
          JOIN products p ON p.id = pv.product_id
          WHERE pv.is_active = TRUE
            AND p.is_active = TRUE
            AND pv.stock <= $1
          ORDER BY
            pv.stock ASC,
            p.name ASC,
            pv.color ASC,
            pv.size ASC
        `,
        [threshold]
      );

      const outOfStock = result.rows.filter(
        (item) => item.stock === 0
      );

      const lowStock = result.rows.filter(
        (item) => item.stock > 0
      );

      return res.json({
        success: true,
        threshold,
        summary: {
          totalAlerts: result.rows.length,
          outOfStockCount: outOfStock.length,
          lowStockCount: lowStock.length,
        },
        alerts: result.rows,
      });
    } catch (error) {
      console.error("Inventory alerts error:", error);

      return res.status(500).json({
        success: false,
        message: "دریافت هشدارهای موجودی با خطا مواجه شد",
      });
    }
  }
);



app.get(
  "/api/admin/inventory/movements",
  authenticateAdminToken,
  requirePermission("inventory.view_movements"),
  async (req, res) => {
    try {
      const productId =
        req.query.productId !== undefined
          ? parseInteger(req.query.productId)
          : null;

      const variantId =
        req.query.variantId !== undefined
          ? parseInteger(req.query.variantId)
          : null;

      const page = Math.max(1, parseInteger(req.query.page) || 1);
      const limit = Math.min(
        100,
        Math.max(1, parseInteger(req.query.limit) || 20)
      );

      if (
        (productId !== null && !validId(productId)) ||
        (variantId !== null && !validId(variantId))
      ) {
        return res.status(400).json({
          success: false,
          message: "شناسه محصول یا تنوع معتبر نیست",
        });
      }

      const conditions = [];
      const params = [];

      if (productId !== null) {
        params.push(productId);
        conditions.push(`im.product_id = $${params.length}`);
      }

      if (variantId !== null) {
        params.push(variantId);
        conditions.push(`im.variant_id = $${params.length}`);
      }

      const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      const countResult = await pool.query(
        `SELECT COUNT(*)::INTEGER AS total
         FROM inventory_movements im
         ${whereClause}`,
        params
      );

      const offset = (page - 1) * limit;

      const result = await pool.query(
        `
          SELECT
            im.id,
            im.product_id,
            p.name AS product_name,
            im.variant_id,
            pv.color,
            pv.size,
            pv.sku,
            im.movement_type,
            im.quantity_change,
            im.stock_before,
            im.stock_after,
            im.reason,
            im.reference_order_id,
            im.created_by_admin_id,
            im.created_at
          FROM inventory_movements im
          JOIN products p ON p.id = im.product_id
          JOIN product_variants pv ON pv.id = im.variant_id
          ${whereClause}
          ORDER BY im.created_at DESC, im.id DESC
          LIMIT $${params.length + 1}
          OFFSET $${params.length + 2}
        `,
        [...params, limit, offset]
      );

      return res.json({
        success: true,
        movements: result.rows,
        pagination: {
          page,
          limit,
          total: countResult.rows[0].total,
          totalPages: Math.ceil(
            countResult.rows[0].total / limit
          ),
        },
      });
    } catch (error) {
      console.error("Get inventory movements error:", error);

      return res.status(500).json({
        success: false,
        message: "دریافت تاریخچه موجودی با خطا مواجه شد",
      });
    }
  }
);


// ==========================================
// مدیریت مدیران و سطح دسترسی
// ==========================================

// 1. دریافت فهرست مدیران
app.get(
  "/api/admin/managers",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          id,
          username,
          full_name,
          role,
          is_active,
          last_login,
          created_at
        FROM admin_users
        ORDER BY id
      `);

      return res.json({
        success: true,
        managers: result.rows,
      });
    } catch (error) {
      console.error("خطا در دریافت مدیران:", error);
      return res.status(500).json({
        success: false,
        message: "خطا در دریافت فهرست مدیران",
      });
    }
  }
);


// 2. دریافت فهرست تمام مجوزهای سیستم
app.get(
  "/api/admin/permissions",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.permissions.manage"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT id, permission_key, title, section
        FROM admin_permissions
        ORDER BY id
      `);

      return res.json({
        success: true,
        permissions: result.rows,
      });
    } catch (error) {
      console.error("خطا در دریافت مجوزها:", error);
      return res.status(500).json({
        success: false,
        message: "خطا در دریافت فهرست دسترسی‌ها",
      });
    }
  }
);


// 3. ایجاد مدیر جدید
app.post(
  "/api/admin/managers",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.create"), adminWriteLimiter,
  async (req, res) => {
    try {
      const { username, password, fullName, role } = req.body;

      if (
        typeof username !== "string" ||
        typeof password !== "string" ||
        typeof fullName !== "string" ||
        !username.trim() ||
        !fullName.trim() ||
        password.length < 8 ||
        !["admin", "inventory_manager"].includes(role)
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات مدیر نامعتبر است. رمز عبور باید حداقل ۸ کاراکتر باشد.",
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const result = await pool.query(
        `INSERT INTO admin_users
          (username, password_hash, full_name, role)
         VALUES ($1, $2, $3, $4)
         RETURNING id, username, full_name, role, is_active, created_at`,
        [
          username.trim(),
          passwordHash,
          fullName.trim(),
          role,
        ]
      );

      return res.status(201).json({
        success: true,
        message: "مدیر جدید با موفقیت ایجاد شد",
        manager: result.rows[0],
      });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "این نام کاربری قبلاً ثبت شده است",
        });
      }

      console.error("خطا در ایجاد مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در ایجاد مدیر جدید",
      });
    }
  }
);


// 4. مشاهده دسترسی‌های یک مدیر
app.get(
  "/api/admin/managers/:adminId/permissions",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.permissions.manage"),
  async (req, res) => {
    try {
      const adminId = req.params.adminId;

      const managerResult = await pool.query(
        `SELECT id, username, full_name, role
         FROM admin_users
         WHERE id = $1`,
        [adminId]
      );

      if (managerResult.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "مدیر موردنظر پیدا نشد",
        });
      }

      const permissionsResult = await pool.query(
        `SELECT ap.id, ap.permission_key, ap.title, ap.section
         FROM admin_user_permissions aup
         JOIN admin_permissions ap
           ON ap.id = aup.permission_id
         WHERE aup.admin_id = $1
         ORDER BY ap.id`,
        [adminId]
      );

      return res.json({
        success: true,
        manager: managerResult.rows[0],
        permissions: permissionsResult.rows,
      });
    } catch (error) {
      console.error("خطا در دریافت دسترسی مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت دسترسی‌های مدیر",
      });
    }
  }
);


// 5. تنظیم کامل دسترسی‌های یک مدیر
app.put(
  "/api/admin/managers/:adminId/permissions",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.permissions.manage"), adminWriteLimiter,
  async (req, res) => {
    const client = await pool.connect();

    try {
      const adminId = req.params.adminId;
      const { permissions } = req.body;

      if (
        !Array.isArray(permissions) ||
        !permissions.every(
          (permission) =>
            typeof permission === "string" &&
            permission.trim().length > 0
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "فهرست دسترسی‌ها نامعتبر است",
        });
      }

      await client.query("BEGIN");

      const managerResult = await client.query(
        `SELECT id, role
         FROM admin_users
         WHERE id = $1
         FOR UPDATE`,
        [adminId]
      );

      if (managerResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "مدیر موردنظر پیدا نشد",
        });
      }

      if (managerResult.rows[0].role === "super_admin") {
        await client.query("ROLLBACK");

        return res.status(403).json({
          success: false,
          message: "دسترسی‌های مدیر اصلی قابل تغییر نیست",
        });
      }

      const uniquePermissions = [...new Set(permissions)];

      const permissionResult = await client.query(
        `SELECT id, permission_key
         FROM admin_permissions
         WHERE permission_key = ANY($1::varchar[])`,
        [uniquePermissions]
      );

      if (permissionResult.rowCount !== uniquePermissions.length) {
        await client.query("ROLLBACK");

        return res.status(400).json({
          success: false,
          message: "یک یا چند دسترسی در سیستم تعریف نشده‌اند",
        });
      }

      await client.query(
        `DELETE FROM admin_user_permissions
         WHERE admin_id = $1`,
        [adminId]
      );

      for (const permission of permissionResult.rows) {
        await client.query(
          `INSERT INTO admin_user_permissions
            (admin_id, permission_id)
           VALUES ($1, $2)`,
          [adminId, permission.id]
        );
      }

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "دسترسی‌های مدیر با موفقیت به‌روزرسانی شد",
        permissions: uniquePermissions,
      });
    } catch (error) {
      await client.query("ROLLBACK");

      console.error("خطا در تنظیم دسترسی مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در ذخیره دسترسی‌های مدیر",
      });
    } finally {
      client.release();
    }
  }
);



// ==========================================
// ویرایش اطلاعات مدیر
// ==========================================

app.put(
  "/api/admin/managers/:adminId",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.update"), adminWriteLimiter,
  async (req, res) => {
    try {
      const adminId = req.params.adminId;
      const { username, fullName } = req.body;

      if (
        !/^\d+$/.test(adminId) ||
        typeof username !== "string" ||
        typeof fullName !== "string" ||
        !username.trim() ||
        !fullName.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات واردشده معتبر نیست",
        });
      }

      const result = await pool.query(
        `UPDATE admin_users
         SET username = $1,
             full_name = $2,
             updated_at = NOW()
         WHERE id = $3
           AND role <> 'super_admin'
         RETURNING id, username, full_name, role, is_active`,
        [username.trim(), fullName.trim(), adminId]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "مدیر پیدا نشد یا امکان ویرایش این مدیر وجود ندارد",
        });
      }

      return res.json({
        success: true,
        message: "اطلاعات مدیر با موفقیت ویرایش شد",
        manager: result.rows[0],
      });
    } catch (error) {
      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "این نام کاربری قبلاً استفاده شده است",
        });
      }

      console.error("خطا در ویرایش مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در ویرایش اطلاعات مدیر",
      });
    }
  }
);


// ==========================================
// غیرفعال کردن مدیر
// ==========================================

app.patch(
  "/api/admin/managers/:adminId/deactivate",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("admins.deactivate"), adminWriteLimiter,
  async (req, res) => {
    try {
      const adminId = req.params.adminId;

      if (!/^\d+$/.test(adminId)) {
        return res.status(400).json({
          success: false,
          message: "شناسه مدیر معتبر نیست",
        });
      }

      if (String(req.user.id) === String(adminId)) {
        return res.status(400).json({
          success: false,
          message: "نمی‌توانید حساب خودتان را غیرفعال کنید",
        });
      }

      const result = await pool.query(
        `UPDATE admin_users
         SET is_active = FALSE,
             updated_at = NOW()
         WHERE id = $1
           AND role <> 'super_admin'
           AND is_active = TRUE
         RETURNING id, username, full_name, role, is_active`,
        [adminId]
      );

      if (result.rowCount === 0) {
        return res.status(404).json({
          success: false,
          message: "مدیر پیدا نشد، قبلاً غیرفعال شده یا امکان غیرفعال کردن آن وجود ندارد",
        });
      }

      return res.json({
        success: true,
        message: "مدیر با موفقیت غیرفعال شد",
        manager: result.rows[0],
      });
    } catch (error) {
      console.error("خطا در غیرفعال کردن مدیر:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در غیرفعال کردن مدیر",
      });
    }
  }
);


// ویرایش آدرس
app.put("/api/addresses/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "شناسه آدرس معتبر نیست.",
      });
    }

    const {
      recipient_name,
      recipient_phone,
      province,
      city,
      postal_code,
      full_address,
      plaque,
      unit,
    } = req.body;

    if (
      !recipient_name?.trim() ||
      !recipient_phone?.trim() ||
      !province?.trim() ||
      !city?.trim() ||
      !postal_code?.trim() ||
      !full_address?.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "لطفاً تمام فیلدهای ضروری را تکمیل کن.",
      });
    }

    const result = await pool.query(
      `UPDATE addresses
       SET recipient_name = $1,
           recipient_phone = $2,
           province = $3,
           city = $4,
           postal_code = $5,
           full_address = $6,
           plaque = $7,
           unit = $8,
           updated_at = NOW()
       WHERE id = $9 AND user_id = $10
       RETURNING *`,
      [
        recipient_name.trim(),
        recipient_phone.trim(),
        province.trim(),
        city.trim(),
        postal_code.trim(),
        full_address.trim(),
        plaque || null,
        unit || null,
        id,
        req.user.id,
      ]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "آدرس مورد نظر پیدا نشد.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "آدرس با موفقیت ویرایش شد.",
      address: result.rows[0],
    });
  } catch (error) {
    console.error("Update address error:", error);

    return res.status(500).json({
      success: false,
      message: "ویرایش آدرس با خطا مواجه شد.",
    });
  }
});


// حذف آدرس
app.delete("/api/addresses/:id", authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    if (!validId(id)) {
      return res.status(400).json({
        success: false,
        message: "شناسه آدرس معتبر نیست.",
      });
    }

    const result = await pool.query(
      `DELETE FROM addresses
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, req.user.id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "آدرس مورد نظر پیدا نشد.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "آدرس با موفقیت حذف شد.",
    });
  } catch (error) {
    console.error("Delete address error:", error);

    return res.status(500).json({
      success: false,
      message: "حذف آدرس با خطا مواجه شد.",
    });
  }
});



// انتخاب آدرس پیش‌فرض
app.patch(
  "/api/addresses/:id/default", authenticateToken, async (req, res) => {
    const client = await pool.connect();

    try {
      const { id } = req.params;

      if (!validId(id)) {
        return res.status(400).json({
          success: false,
          message: "شناسه آدرس معتبر نیست.",
        });
      }

      await client.query("BEGIN");

      // بررسی اینکه آدرس متعلق به کاربر فعلی باشد
      const addressResult = await client.query(
        `SELECT id
         FROM addresses
         WHERE id = $1 AND user_id = $2
         FOR UPDATE`,
        [id, req.user.id]
      );

      if (addressResult.rowCount === 0) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "آدرس مورد نظر پیدا نشد.",
        });
      }

      // حذف وضعیت پیش‌فرض از آدرس‌های قبلی کاربر
      await client.query(
        `UPDATE addresses
         SET is_default = false,
             updated_at = NOW()
         WHERE user_id = $1`,
        [req.user.id]
      );

      // پیش‌فرض کردن آدرس انتخاب‌شده
      const result = await client.query(
        `UPDATE addresses
         SET is_default = true,
             updated_at = NOW()
         WHERE id = $1 AND user_id = $2
         RETURNING *`,
        [id, req.user.id]
      );

      await client.query("COMMIT");

      return res.status(200).json({
        success: true,
        message: "آدرس پیش‌فرض با موفقیت تغییر کرد.",
        address: result.rows[0],
      });
    } catch (error) {
      await client.query("ROLLBACK");

      console.error("Set default address error:", error);

      return res.status(500).json({
        success: false,
        message: "تغییر آدرس پیش‌فرض با خطا مواجه شد.",
      });
    } finally {
      client.release();
    }
  }
);




// ===============================
// START ZARINPAL PAYMENT
// ===============================

app.post("/api/payments/zarinpal/request", authenticateToken, paymentRequestLimiter,
 async (req, res) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    if (!ZARINPAL_MERCHANT_ID) {
      return res.status(500).json({
        success: false,
        message: "Zarinpal merchant ID is not configured",
      });
    }

    const orderId = Number(req.body.orderId);

    if (!Number.isSafeInteger(orderId) || orderId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid order ID",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    // قفل سفارش برای جلوگیری از درخواست پرداخت هم‌زمان
    const orderResult = await client.query(
      `SELECT id, order_number, total_amount
       FROM orders
       WHERE id = $1
         AND user_id = $2
         AND status = 'pending'
         AND payment_status = 'unpaid'
         AND stock_reserved = TRUE
       FOR UPDATE`,
      [orderId, req.user.id]
    );

    if (orderResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(404).json({
        success: false,
        message: "Order not found or is not payable",
      });
    }

    const order = orderResult.rows[0];

    // پیدا کردن رزرو پرداختی که هنگام ثبت سفارش ایجاد شده است
    const attemptResult = await client.query(
      `SELECT id, authority, amount_rial
       FROM payment_attempts
       WHERE order_id = $1
         AND status = 'pending'
       FOR UPDATE`,
      [orderId]
    );

    if (attemptResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(409).json({
        success: false,
        message: "No pending payment reservation found",
      });
    }

    const attempt = attemptResult.rows[0];

    // اگر قبلاً برای این رزرو authority ساخته شده، همان لینک را برگردان
    if (attempt.authority) {
      const paymentUrl = `${ZARINPAL_START_PAY_URL}${attempt.authority}`;

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        paymentUrl,
        orderId: order.id,
      });
    }

    // مبلغ ذخیره‌شده در رزرو پرداخت، به ریال است
    const amountRial = BigInt(attempt.amount_rial);

    if (
      amountRial <= 0n ||
      amountRial > BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Invalid order amount",
      });
    }

    const callbackUrl =
      `${BACKEND_URL}/api/payments/zarinpal/callback`;

    const gatewayResponse = await fetch(ZARINPAL_REQUEST_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        merchant_id: ZARINPAL_MERCHANT_ID,
        amount: Number(amountRial),
        callback_url: callbackUrl,
        description: `Payment for order ${order.order_number}`,
      }),
    });

    const gatewayData = await gatewayResponse.json();

    if (
      !gatewayResponse.ok ||
      gatewayData?.data?.code !== 100 ||
      !gatewayData?.data?.authority
    ) {
      console.error("Zarinpal request error:", gatewayData);

      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(502).json({
        success: false,
        message:
          gatewayData?.errors?.message ||
          "Could not create Zarinpal payment",
      });
    }

    const authority = gatewayData.data.authority;

    // به‌روزرسانی همان رکورد قبلی؛ رکورد جدید نمی‌سازیم
    await client.query(
      `UPDATE payment_attempts
 SET authority = $1,
     gateway_response = $2,
     expires_at = NOW() + INTERVAL '30 minutes',
     updated_at = NOW()
 WHERE id = $3
   AND status = 'pending'
   AND authority IS NULL`,
      [
        authority,
        JSON.stringify(gatewayData),
        attempt.id,
      ]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    const paymentUrl = `${ZARINPAL_START_PAY_URL}${authority}`;

    return res.json({
      success: true,
      paymentUrl,
      orderId: order.id,
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Start payment error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not start payment",
    });
  } finally {
    client.release();
  }
});


// ===============================
// ZARINPAL CALLBACK & VERIFY
// ===============================

app.get("/api/payments/zarinpal/callback", async (req, res) => {
  const authority = req.query.Authority;
  const paymentStatus = req.query.Status;

  if (!authority || typeof authority !== "string") {
    return res.redirect(getPaymentResultUrl("failed"));
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // قفل کردن رکورد پرداخت و سفارش تا پایان تأیید زرین‌پال
   
    // ابتدا شناسه سفارش مربوط به Authority را پیدا می‌کنیم.
    const initialAttempt = await client.query(
      `SELECT id, order_id
       FROM payment_attempts
       WHERE authority = $1`,
      [authority]
    );

    if (initialAttempt.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.redirect(getPaymentResultUrl("failed"));
    }

    // ابتدا سفارش را قفل می‌کنیم.
    const orderLock = await client.query(
      `SELECT id
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [initialAttempt.rows[0].order_id]
    );

    if (orderLock.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.redirect(getPaymentResultUrl("failed"));
    }

    // سپس رکورد پرداخت را قفل می‌کنیم.
    const attemptResult = await client.query(
      `SELECT
         pa.id,
         pa.order_id,
         pa.amount_rial,
         pa.status,
         o.payment_status
       FROM payment_attempts pa
       JOIN orders o ON o.id = pa.order_id
       WHERE pa.id = $1
         AND pa.authority = $2
       FOR UPDATE OF pa`,
      [initialAttempt.rows[0].id, authority]
    );

    if (attemptResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.redirect(getPaymentResultUrl("failed"));
    }


    if (attemptResult.rowCount === 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.redirect(getPaymentResultUrl("failed"));
    }

    const attempt = attemptResult.rows[0];

    // اگر قبلاً پرداخت تأیید شده باشد، نتیجه موفق را نمایش می‌دهیم.
    if (
      attempt.status === "paid" ||
      attempt.payment_status === "paid"
    ) {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.redirect(
        getPaymentResultUrl("success", attempt.order_id)
      );
    }

    if (attempt.status !== "pending") {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.redirect(
        getPaymentResultUrl("failed", attempt.order_id)
      );
    }

    // اگر کاربر پرداخت را لغو کرده باشد
    if (paymentStatus !== "OK") {
      await client.query(
        `UPDATE payment_attempts
         SET status = 'failed',
             updated_at = NOW()
         WHERE id = $1
           AND status = 'pending'`,
        [attempt.id]
      );

      await restoreOrderStock(client, attempt.order_id);

      await client.query(
        `UPDATE orders
         SET payment_status = 'failed',
             updated_at = NOW()
         WHERE id = $1
           AND payment_status = 'unpaid'`,
        [attempt.order_id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.redirect(
        getPaymentResultUrl("failed", attempt.order_id)
      );
    }

    // بررسی معتبر بودن مبلغ
    const amountRialBigInt = BigInt(attempt.amount_rial);

if (
  amountRialBigInt <= 0n ||
  amountRialBigInt > BigInt(Number.MAX_SAFE_INTEGER)
) {
  await client.query("ROLLBACK");
  transactionStarted = false;

  console.error("Invalid payment amount:", attempt.amount_rial);

  return res.redirect(
    getPaymentResultUrl("failed", attempt.order_id)
  );
}

const amountRial = Number(amountRialBigInt);

    if (!Number.isSafeInteger(amountRial) || amountRial <= 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      console.error("Invalid payment amount:", attempt.amount_rial);

      return res.redirect(
        getPaymentResultUrl("failed", attempt.order_id)
      );
    }

    // تأیید پرداخت در زرین‌پال
    const verifyResponse = await fetch(ZARINPAL_VERIFY_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        merchant_id: ZARINPAL_MERCHANT_ID,
        amount: amountRial,
        authority,
      }),
    });

    const verifyData = await verifyResponse.json();
    const verifyCode = verifyData?.data?.code;

    // خطای ارتباط یا پاسخ نامعتبر:
    // پرداخت را pending نگه می‌داریم تا بعداً دوباره بررسی شود.
    if (!verifyResponse.ok || typeof verifyCode !== "number") {
      console.error("Zarinpal verify error:", verifyData);

      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.redirect(
        getPaymentResultUrl("failed", attempt.order_id)
      );
    }

    // کدهای 100 و 101 به معنی پرداخت تأییدشده هستند.
    if (verifyCode !== 100 && verifyCode !== 101) {
      console.error("Zarinpal payment verification failed:", verifyData);

      await client.query(
        `UPDATE payment_attempts
         SET status = 'failed',
             gateway_response = $1,
             updated_at = NOW()
         WHERE id = $2
           AND status = 'pending'`,
        [JSON.stringify(verifyData), attempt.id]
      );

      await restoreOrderStock(client, attempt.order_id);

      await client.query(
        `UPDATE orders
         SET payment_status = 'failed',
             updated_at = NOW()
         WHERE id = $1
           AND payment_status = 'unpaid'`,
        [attempt.order_id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.redirect(
        getPaymentResultUrl("failed", attempt.order_id)
      );
    }



    // قفل کردن سفارش
const lockedOrderResult = await client.query(
  `SELECT id, status, payment_status, stock_reserved
   FROM orders
   WHERE id = $1
   FOR UPDATE`,
  [attempt.order_id]
);

if (lockedOrderResult.rowCount === 0) {
  throw new Error("سفارش پیدا نشد");
}

const lockedOrder = lockedOrderResult.rows[0];

if (lockedOrder.status === "cancelled") {
  const paidAttemptResult = await client.query(
    `UPDATE payment_attempts
     SET status = 'paid',
         verified_at = NOW(),
         gateway_response = $1,
         updated_at = NOW()
     WHERE id = $2
       AND status = 'pending'
     RETURNING id`,
    [JSON.stringify(verifyData), attempt.id]
  );

  if (paidAttemptResult.rowCount === 0) {
    throw new Error("وضعیت پرداخت قبلاً تغییر کرده است");
  }

  await client.query(
    `UPDATE orders
     SET payment_status = 'paid',
         refund_status = 'pending',
         refund_amount = total_amount,
         updated_at = NOW()
     WHERE id = $1
       AND status = 'cancelled'`,
    [attempt.order_id]
  );

  await client.query("COMMIT");
  transactionStarted = false;

  return res.redirect(
    getPaymentResultUrl("refund_pending", attempt.order_id)
  );
}


// اگر قبلاً پرداخت شده، callback تکراری است.
if (lockedOrder.payment_status === "paid") {
  await client.query("COMMIT");
  transactionStarted = false;

  return res.redirect(
    getPaymentResultUrl("success", attempt.order_id)
  );
}

// ثبت پرداخت موفق
const paidAttemptResult = await client.query(
  `UPDATE payment_attempts
   SET status = 'paid',
       verified_at = NOW(),
       gateway_response = $1,
       updated_at = NOW()
   WHERE id = $2
     AND status = 'pending'
   RETURNING id`,
  [JSON.stringify(verifyData), attempt.id]
);

if (paidAttemptResult.rowCount === 0) {
  throw new Error("وضعیت پرداخت قبلاً تغییر کرده است");
}

await client.query(
  `UPDATE orders
   SET payment_status = 'paid',
       updated_at = NOW()
   WHERE id = $1
     AND payment_status = 'unpaid'`,
  [attempt.order_id]
);

await syncCouponUsageCount(client, attempt.order_id);

await consumeOrderStockReservation(client, attempt.order_id);

    await client.query("COMMIT");
    transactionStarted = false;

    return res.redirect(
      getPaymentResultUrl("success", attempt.order_id)
    );
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
      transactionStarted = false;
    }

    console.error("Zarinpal callback error:", error);

    return res.redirect(
      getPaymentResultUrl("failed")
    );
  } finally {
    client.release();
  }
});



// برگرداندن موجودی رزروشده؛ فقط داخل تراکنش دیتابیس فراخوانی شود.
async function restoreOrderStock(client, orderId) {
  // فقط یک بار رزرو سفارش آزاد می‌شود؛
  // پرداخت‌شده یا پرداخت‌نشده بودن سفارش تفاوتی ندارد.
  const reservationResult = await client.query(
    `UPDATE orders
     SET stock_reserved = FALSE,
         updated_at = NOW()
     WHERE id = $1
       AND stock_reserved = TRUE
     RETURNING id`,
    [orderId]
  );

  // اگر رزرو قبلاً آزاد شده باشد، موجودی دوباره برنمی‌گردد.
  if (reservationResult.rowCount === 0) {
    return false;
  }

  // تعداد هر تنوع در سفارش
  const itemsResult = await client.query(
    `SELECT
       product_id,
       product_variant_id,
       SUM(quantity)::INTEGER AS quantity
     FROM order_items
     WHERE order_id = $1
     GROUP BY product_id, product_variant_id`,
    [orderId]
  );

  if (itemsResult.rows.length === 0) {
    throw new Error("اقلام سفارش برای آزادسازی موجودی پیدا نشدند");
  }

  if (
    itemsResult.rows.some(
      (item) =>
        item.product_id === null ||
        item.product_variant_id === null
    )
  ) {
    throw new Error(
      "شناسه محصول یا تنوع یکی از اقلام سفارش ثبت نشده است"
    );
  }

  const productIds = new Set();

  // برگرداندن موجودی دقیق هر رنگ و سایز
  for (const item of itemsResult.rows) {
    const result = await client.query(
      `UPDATE product_variants
       SET stock = stock + $1,
           updated_at = NOW()
       WHERE id = $2
         AND product_id = $3
       RETURNING id`,
      [
        item.quantity,
        item.product_variant_id,
        item.product_id,
      ]
    );

    if (result.rowCount === 0) {
      throw new Error(
        `تنوع محصول با شناسه ${item.product_variant_id} پیدا نشد`
      );
    }

    productIds.add(Number(item.product_id));
  }

  // هماهنگ کردن موجودی کلی محصولات با مجموع تنوع‌های فعال
  await client.query(
    `UPDATE products p
     SET stock = (
       SELECT COALESCE(SUM(pv.stock), 0)
       FROM product_variants pv
       WHERE pv.product_id = p.id
         AND pv.is_active = TRUE
     ),
     updated_at = NOW()
     WHERE p.id = ANY($1::integer[])`,
    [[...productIds]]
  );

  return true;
}





// همگام‌سازی تعداد استفاده از کوپن بر اساس سفارش‌های پرداخت‌شده
async function syncCouponUsageCount(client, orderId) {
  const orderResult = await client.query(
    `SELECT coupon_code
     FROM orders
     WHERE id = $1
       AND payment_status = 'paid'
       AND coupon_code IS NOT NULL`,
    [orderId]
  );

  if (orderResult.rowCount === 0) return;

  const couponCode = orderResult.rows[0].coupon_code;

  // قفل کوپن برای جلوگیری از محاسبه هم‌زمان و اشتباه
  const couponLock = await client.query(
    `SELECT code
     FROM discount_coupons
     WHERE code = $1
     FOR UPDATE`,
    [couponCode]
  );

  if (couponLock.rowCount === 0) return;

  // شمارش سفارش‌هایی که واقعاً پرداخت شده‌اند
  const countResult = await client.query(
    `SELECT COUNT(*)::INTEGER AS paid_count
     FROM orders
     WHERE coupon_code = $1
       AND payment_status = 'paid'`,
    [couponCode]
  );

  await client.query(
    `UPDATE discount_coupons
     SET usage_count = $1
     WHERE code = $2`,
    [countResult.rows[0].paid_count, couponCode]
  );
}


// مصرف رزرو بعد از پرداخت موفق؛ موجودی دوباره به انبار برنمی‌گردد.

async function consumeOrderStockReservation(client, orderId) {
  const result = await client.query(
    `UPDATE orders
     SET stock_reserved = FALSE,
         updated_at = NOW()
     WHERE id = $1
       AND stock_reserved = TRUE
       AND payment_status = 'paid'
     RETURNING id`,
    [orderId]
  );

  return result.rowCount > 0;
}


// ناموفق کردن پرداخت و آزادسازی موجودی.

async function failPaymentAttempt(authority, finalStatus = "failed") {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // ابتدا شناسه سفارش را پیدا می‌کنیم.
    const initialResult = await client.query(
      `SELECT id, order_id
       FROM payment_attempts
       WHERE authority = $1`,
      [authority]
    );

    if (initialResult.rowCount === 0) {
      await client.query("COMMIT");
      return;
    }

    const orderId = initialResult.rows[0].order_id;

    // ابتدا سفارش را قفل می‌کنیم.
    const orderResult = await client.query(
      `SELECT id
       FROM orders
       WHERE id = $1
       FOR UPDATE`,
      [orderId]
    );

    if (orderResult.rowCount === 0) {
      await client.query("COMMIT");
      return;
    }

    // سپس پرداخت را قفل و وضعیت آن را تغییر می‌دهیم.
    const attemptResult = await client.query(
      `UPDATE payment_attempts
       SET status = $1,
           updated_at = NOW()
       WHERE authority = $2
         AND status = 'pending'
       RETURNING order_id`,
      [finalStatus, authority]
    );

    if (attemptResult.rowCount > 0) {
      await restoreOrderStock(client, orderId);

      await client.query(
        `UPDATE orders
         SET payment_status = 'failed',
             updated_at = NOW()
         WHERE id = $1
           AND payment_status = 'unpaid'`,
        [orderId]
      );
    }

    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}



// پرداخت‌های منقضی‌شده را پیدا می‌کند و موجودی آن‌ها را آزاد می‌کند.

async function expirePendingPayments() {
  const client = await pool.connect();

  try {
    // ابتدا سفارش‌های دارای پرداخت منقضی‌شده را پیدا می‌کنیم.
    const candidates = await client.query(
      `SELECT id, order_id
       FROM payment_attempts
       WHERE status = 'pending'
         AND expires_at <= NOW()
       ORDER BY expires_at ASC`
    );

    for (const candidate of candidates.rows) {
      await client.query("BEGIN");

      try {
        // ترتیب قفل‌ها: اول سفارش، سپس پرداخت
        const orderLock = await client.query(
          `SELECT id
           FROM orders
           WHERE id = $1
           FOR UPDATE`,
          [candidate.order_id]
        );

        if (orderLock.rowCount === 0) {
          await client.query("COMMIT");
          continue;
        }

        // پس از گرفتن قفل سفارش، وضعیت پرداخت را دوباره بررسی می‌کنیم.
        const attemptLock = await client.query(
          `SELECT id, order_id
           FROM payment_attempts
           WHERE id = $1
             AND status = 'pending'
             AND expires_at <= NOW()
           FOR UPDATE`,
          [candidate.id]
        );

        if (attemptLock.rowCount === 0) {
          await client.query("COMMIT");
          continue;
        }

        await client.query(
          `UPDATE payment_attempts
           SET status = 'expired',
               updated_at = NOW()
           WHERE id = $1`,
          [candidate.id]
        );

        await restoreOrderStock(client, candidate.order_id);

        await client.query(
          `UPDATE orders
           SET payment_status = 'failed',
               updated_at = NOW()
           WHERE id = $1
             AND payment_status = 'unpaid'`,
          [candidate.order_id]
        );

        await client.query("COMMIT");
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      }
    }
  } catch (error) {
    console.error("Expire payments error:", error);
  } finally {
    client.release();
  }
}

// ویرایش و دریافت درباره ما
app.get("/api/about", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM about_page ORDER BY id ASC LIMIT 1"
    );

    res.json({
      success: true,
      about: result.rows[0] || null
    });
  } catch (error) {
    console.error("Get about page error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت اطلاعات درباره ما"
    });
  }
});



app.put("/api/admin/about", authenticateAdminToken, requireAdmin, requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        title,
        content,
        image,
        welcome_text,
        intro_title,
        intro_description,
        story_title,
        story_paragraph_1,
        story_paragraph_2,
        values_title,
        value_1_title,
        value_1_description,
        value_2_title,
        value_2_description,
        value_3_title,
        value_3_description,
        final_title,
        final_description,
        button_text,
      } = req.body;

      const result = await pool.query(
        `UPDATE about_page SET
          title = $1,
          content = $2,
          image = $3,
          welcome_text = $4,
          intro_title = $5,
          intro_description = $6,
          story_title = $7,
          story_paragraph_1 = $8,
          story_paragraph_2 = $9,
          values_title = $10,
          value_1_title = $11,
          value_1_description = $12,
          value_2_title = $13,
          value_2_description = $14,
          value_3_title = $15,
          value_3_description = $16,
          final_title = $17,
          final_description = $18,
          button_text = $19,
          updated_at = NOW()
        WHERE id = (
          SELECT id FROM about_page ORDER BY id ASC LIMIT 1
        )
        RETURNING *`,
        [
          title ?? "",
          content ?? "",
          image || null,
          welcome_text ?? "",
          intro_title ?? "",
          intro_description ?? "",
          story_title ?? "",
          story_paragraph_1 ?? "",
          story_paragraph_2 ?? "",
          values_title ?? "",
          value_1_title ?? "",
          value_1_description ?? "",
          value_2_title ?? "",
          value_2_description ?? "",
          value_3_title ?? "",
          value_3_description ?? "",
          final_title ?? "",
          final_description ?? "",
          button_text ?? "",
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "اطلاعات صفحه درباره ما پیدا نشد",
        });
      }

      return res.json({
        success: true,
        message: "صفحه درباره ما با موفقیت ویرایش شد",
        about: result.rows[0],
      });
    } catch (error) {
      console.error("Update about page error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در ذخیره اطلاعات درباره ما",
      });
    }
  }
);


// ==================== CONTACT PAGE ====================

// دریافت اطلاعات صفحه تماس با ما
app.get("/api/contact", async (req, res) => {
  try {
    const pageResult = await pool.query(
      "SELECT * FROM contact_page ORDER BY id ASC LIMIT 1"
    );

    const methodsResult = await pool.query(
      `SELECT * FROM contact_methods
       WHERE is_active = TRUE
       ORDER BY sort_order ASC, id ASC`
    );

    res.json({
      success: true,
      page: pageResult.rows[0] || null,
      methods: methodsResult.rows,
    });
  } catch (error) {
    console.error("Get contact page error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت اطلاعات تماس با ما",
    });
  }
});

// ویرایش اطلاعات اصلی صفحه تماس با ما
app.put(
  "/api/admin/contact",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        welcome_text,
        title,
        description,
        bottom_title,
        bottom_description,
      } = req.body;

      const result = await pool.query(
        `UPDATE contact_page SET
          welcome_text = $1,
          title = $2,
          description = $3,
          bottom_title = $4,
          bottom_description = $5,
          updated_at = NOW()
        WHERE id = (
          SELECT id FROM contact_page ORDER BY id ASC LIMIT 1
        )
        RETURNING *`,
        [
          welcome_text ?? "",
          title ?? "",
          description ?? "",
          bottom_title ?? "",
          bottom_description ?? "",
        ]
      );

      res.json({
        success: true,
        message: "اطلاعات صفحه تماس با ما ذخیره شد",
        page: result.rows[0],
      });
    } catch (error) {
      console.error("Update contact page error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره اطلاعات تماس با ما",
      });
    }
  }
);

// افزودن راه ارتباطی جدید
app.post(
  "/api/admin/contact/methods",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        icon,
        link,
        button_text,
        sort_order,
      } = req.body;

      if (!title?.trim() || !link?.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان و لینک راه ارتباطی الزامی است",
        });
      }

      const result = await pool.query(
        `INSERT INTO contact_methods
          (title, description, icon, link, button_text, sort_order)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING *`,
        [
          title.trim(),
          description ?? "",
          icon || "message-circle",
          link.trim(),
          button_text || "ارتباط با ما",
          Number(sort_order) || 0,
        ]
      );

      res.status(201).json({
        success: true,
        message: "راه ارتباطی جدید اضافه شد",
        method: result.rows[0],
      });
    } catch (error) {
      console.error("Add contact method error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در افزودن راه ارتباطی",
      });
    }
  }
);

// ویرایش راه ارتباطی
app.put(
  "/api/admin/contact/methods/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        title,
        description,
        icon,
        link,
        button_text,
        sort_order,
        is_active,
      } = req.body;

      if (!title?.trim() || !link?.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان و لینک راه ارتباطی الزامی است",
        });
      }

      const result = await pool.query(
        `UPDATE contact_methods SET
          title = $1,
          description = $2,
          icon = $3,
          link = $4,
          button_text = $5,
          sort_order = $6,
          is_active = $7,
          updated_at = NOW()
        WHERE id = $8
        RETURNING *`,
        [
          title.trim(),
          description ?? "",
          icon || "message-circle",
          link.trim(),
          button_text || "ارتباط با ما",
          Number(sort_order) || 0,
          is_active !== false,
          req.params.id,
        ]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "راه ارتباطی پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "راه ارتباطی ویرایش شد",
        method: result.rows[0],
      });
    } catch (error) {
      console.error("Edit contact method error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ویرایش راه ارتباطی",
      });
    }
  }
);

// حذف راه ارتباطی
app.delete(
  "/api/admin/contact/methods/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM contact_methods WHERE id = $1 RETURNING id",
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "راه ارتباطی پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "راه ارتباطی حذف شد",
      });
    } catch (error) {
      console.error("Delete contact method error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف راه ارتباطی",
      });
    }
  }
);


// ================= FAQ APIs =================

// دریافت اطلاعات صفحه سؤالات متداول
app.get("/api/faq", async (req, res) => {
  try {
    const pageResult = await pool.query(
      "SELECT * FROM faq_page ORDER BY id ASC LIMIT 1"
    );

    const categoriesResult = await pool.query(`
      SELECT
        c.id,
        c.title,
        c.icon,
        c.sort_order,
        COALESCE(
          json_agg(
            json_build_object(
              'id', q.id,
              'question', q.question,
              'answer', q.answer,
              'sort_order', q.sort_order
            )
            ORDER BY q.sort_order ASC, q.id ASC
          ) FILTER (WHERE q.id IS NOT NULL),
          '[]'
        ) AS questions
      FROM faq_categories c
      LEFT JOIN faq_questions q
  ON q.category_id = c.id
      WHERE c.is_active = TRUE
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `);

    res.json({
      success: true,
      page: pageResult.rows[0] || null,
      categories: categoriesResult.rows
    });
  } catch (error) {
    console.error("Get FAQ error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت سؤالات متداول"
    });
  }
});


// ویرایش متن‌های اصلی صفحه
app.put(
  "/api/admin/faq",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        welcome_text,
        title,
        description,
        support_label,
        support_title,
        search_placeholder,
        footer_title,
        footer_description,
        footer_button_text
      } = req.body;

      const result = await pool.query(
        `UPDATE faq_page SET
          welcome_text = $1,
          title = $2,
          description = $3,
          support_label = $4,
          support_title = $5,
          search_placeholder = $6,
          footer_title = $7,
          footer_description = $8,
          footer_button_text = $9,
          updated_at = NOW()
        WHERE id = (
          SELECT id FROM faq_page ORDER BY id ASC LIMIT 1
        )
        RETURNING *`,
        [
          welcome_text,
          title,
          description,
          support_label,
          support_title,
          search_placeholder,
          footer_title,
          footer_description,
          footer_button_text
        ]
      );

      res.json({ success: true, page: result.rows[0] });
    } catch (error) {
      console.error("Update FAQ page error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ذخیره اطلاعات صفحه"
      });
    }
  }
);


// افزودن دسته‌بندی
app.post(
  "/api/admin/faq/categories",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { title, icon, sort_order } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان دسته‌بندی الزامی است"
        });
      }

      const result = await pool.query(
        `INSERT INTO faq_categories (title, icon, sort_order)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [title.trim(), icon || "message-circle", sort_order || 0]
      );

      res.status(201).json({
        success: true,
        category: result.rows[0]
      });
    } catch (error) {
      console.error("Create FAQ category error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در افزودن دسته‌بندی"
      });
    }
  }
);


// ویرایش دسته‌بندی
app.put(
  "/api/admin/faq/categories/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { title, icon, sort_order, is_active } = req.body;

      const result = await pool.query(
        `UPDATE faq_categories SET
          title = $1,
          icon = $2,
          sort_order = $3,
          is_active = $4,
          updated_at = NOW()
         WHERE id = $5
         RETURNING *`,
        [title, icon, sort_order, is_active, req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "دسته‌بندی پیدا نشد"
        });
      }

      res.json({ success: true, category: result.rows[0] });
    } catch (error) {
      console.error("Update FAQ category error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ویرایش دسته‌بندی"
      });
    }
  }
);


// حذف دسته‌بندی
app.delete(
  "/api/admin/faq/categories/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM faq_categories WHERE id = $1 RETURNING id",
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "دسته‌بندی پیدا نشد"
        });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Delete FAQ category error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف دسته‌بندی"
      });
    }
  }
);


// افزودن سؤال
app.post(
  "/api/admin/faq/questions",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { category_id, question, answer, sort_order } = req.body;

      if (!category_id || !question?.trim() || !answer?.trim()) {
        return res.status(400).json({
          success: false,
          message: "دسته‌بندی، سؤال و پاسخ الزامی هستند"
        });
      }

      const result = await pool.query(
        `INSERT INTO faq_questions
          (category_id, question, answer, sort_order)
         VALUES ($1, $2, $3, $4)
         RETURNING *`,
        [category_id, question.trim(), answer.trim(), sort_order || 0]
      );

      res.status(201).json({
        success: true,
        question: result.rows[0]
      });
    } catch (error) {
      console.error("Create FAQ question error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در افزودن سؤال"
      });
    }
  }
);


// ویرایش سؤال
app.put(
  "/api/admin/faq/questions/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        category_id,
        question,
        answer,
        sort_order,
        is_active
      } = req.body;

      const result = await pool.query(
        `UPDATE faq_questions SET
          category_id = $1,
          question = $2,
          answer = $3,
          sort_order = $4,
          is_active = $5,
          updated_at = NOW()
         WHERE id = $6
         RETURNING *`,
        [
          category_id,
          question,
          answer,
          sort_order,
          is_active,
          req.params.id
        ]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "سؤال پیدا نشد"
        });
      }

      res.json({ success: true, question: result.rows[0] });
    } catch (error) {
      console.error("Update FAQ question error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ویرایش سؤال"
      });
    }
  }
);


// حذف سؤال
app.delete(
  "/api/admin/faq/questions/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM faq_questions WHERE id = $1 RETURNING id",
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "سؤال پیدا نشد"
        });
      }

      res.json({ success: true });
    } catch (error) {
      console.error("Delete FAQ question error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف سؤال"
      });
    }
  }
);




// ==========================================
// Homepage Banners APIs
// ==========================================

// دریافت بنرهای فعال برای سایت
app.get("/api/homepage/banners", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM homepage_banners
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, id ASC
    `);

    res.json({
      success: true,
      banners: result.rows,
    });
  } catch (error) {
    console.error("Get homepage banners error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت بنرها",
    });
  }
});


// دریافت تمام بنرها برای پنل مدیریت
app.get(
  "/api/admin/homepage/banners",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT *
        FROM homepage_banners
        ORDER BY sort_order ASC, id ASC
      `);

      res.json({
        success: true,
        banners: result.rows,
      });
    } catch (error) {
      console.error("Get admin banners error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در دریافت بنرها",
      });
    }
  }
);


// افزودن بنر جدید
app.post(
  "/api/admin/homepage/banners",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        image,
        title = "",
        subtitle = "",
        description = "",
        button_text = "مشاهده محصولات",
        button_link = "/products",
        sort_order = 0,
        is_active = true,
      } = req.body;

      if (!image || !image.trim()) {
        return res.status(400).json({
          success: false,
          message: "تصویر بنر الزامی است",
        });
      }

      const result = await pool.query(
        `INSERT INTO homepage_banners
        (
          image,
          title,
          subtitle,
          description,
          button_text,
          button_link,
          sort_order,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
        [
          image,
          title,
          subtitle,
          description,
          button_text,
          button_link,
          Number(sort_order) || 0,
          is_active !== false,
        ]
      );

      res.status(201).json({
        success: true,
        message: "بنر با موفقیت اضافه شد",
        banner: result.rows[0],
      });
    } catch (error) {
      console.error("Create banner error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در افزودن بنر",
      });
    }
  }
);


// ویرایش بنر
app.put(
  "/api/admin/homepage/banners/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        image,
        title = "",
        subtitle = "",
        description = "",
        button_text = "مشاهده محصولات",
        button_link = "/products",
        sort_order = 0,
        is_active = true,
      } = req.body;

      const result = await pool.query(
        `UPDATE homepage_banners
        SET
          image = COALESCE($1, image),
          title = $2,
          subtitle = $3,
          description = $4,
          button_text = $5,
          button_link = $6,
          sort_order = $7,
          is_active = $8,
          updated_at = NOW()
        WHERE id = $9
        RETURNING *`,
        [
          image || null,
          title,
          subtitle,
          description,
          button_text,
          button_link,
          Number(sort_order) || 0,
          is_active !== false,
          req.params.id,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "بنر موردنظر پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "بنر با موفقیت ویرایش شد",
        banner: result.rows[0],
      });
    } catch (error) {
      console.error("Update banner error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در ویرایش بنر",
      });
    }
  }
);


// حذف بنر
app.delete(
  "/api/admin/homepage/banners/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `DELETE FROM homepage_banners
         WHERE id = $1
         RETURNING id`,
        [req.params.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "بنر موردنظر پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "بنر با موفقیت حذف شد",
      });
    } catch (error) {
      console.error("Delete banner error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف بنر",
      });
    }
  }
);


// ==========================================
// Collections APIs
// ==========================================

// دریافت کالکشن‌های فعال برای سایت
app.get("/api/collections", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM collections
      WHERE is_active = TRUE
      ORDER BY sort_order ASC, id ASC
    `);

    res.json({
      success: true,
      collections: result.rows,
    });
  } catch (error) {
    console.error("Get collections error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت کالکشن‌ها",
    });
  }
});


// دریافت جزئیات یک کالکشن همراه محصولاتش برای سایت
app.get("/api/collections/:slug", async (req, res) => {
  try {
    const collectionResult = await pool.query(
      `SELECT *
       FROM collections
       WHERE slug = $1 AND is_active = TRUE`,
      [req.params.slug]
    );

    if (collectionResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "کالکشن موردنظر پیدا نشد",
      });
    }

    const productsResult = await pool.query(
      `SELECT
        p.*,
        cp.sort_order AS collection_sort_order
       FROM collection_products cp
       JOIN products p ON p.id = cp.product_id
       WHERE cp.collection_id = $1
       AND p.is_active = TRUE
       ORDER BY cp.sort_order ASC, cp.id ASC`,
      [collectionResult.rows[0].id]
    );

    res.json({
      success: true,
      collection: collectionResult.rows[0],
      products: productsResult.rows,
    });
  } catch (error) {
    console.error("Get collection details error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت اطلاعات کالکشن",
    });
  }
});


// دریافت تمام کالکشن‌ها برای پنل مدیریت
app.get(
  "/api/admin/collections",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const result = await pool.query(`
        SELECT
          c.*,
          COUNT(cp.id)::INTEGER AS product_count
        FROM collections c
        LEFT JOIN collection_products cp ON cp.collection_id = c.id
        GROUP BY c.id
        ORDER BY c.sort_order ASC, c.id ASC
      `);

      res.json({
        success: true,
        collections: result.rows,
      });
    } catch (error) {
      console.error("Get admin collections error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در دریافت کالکشن‌ها",
      });
    }
  }
);


// دریافت جزئیات کالکشن برای پنل مدیریت همراه محصولات
app.get(
  "/api/admin/collections/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const collectionResult = await pool.query(
        `SELECT *
         FROM collections
         WHERE id = $1`,
        [req.params.id]
      );

      if (collectionResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "کالکشن موردنظر پیدا نشد",
        });
      }

      const productsResult = await pool.query(
        `SELECT
          p.*,
          cp.sort_order AS collection_sort_order
         FROM collection_products cp
         JOIN products p ON p.id = cp.product_id
         WHERE cp.collection_id = $1
         ORDER BY cp.sort_order ASC, cp.id ASC`,
        [req.params.id]
      );

      res.json({
        success: true,
        collection: collectionResult.rows[0],
        products: productsResult.rows,
      });
    } catch (error) {
      console.error("Get admin collection details error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در دریافت جزئیات کالکشن",
      });
    }
  }
);


// افزودن کالکشن جدید
app.post(
  "/api/admin/collections",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        title,
        slug,
        subtitle = "",
        description = "",
        image = "",
        button_text = "مشاهده محصولات",
        button_link = "",
        sort_order = 0,
        is_active = true,
      } = req.body;

      if (!title?.trim() || !slug?.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان و آدرس کالکشن الزامی است",
        });
      }

      const result = await pool.query(
        `INSERT INTO collections
        (
          title,
          slug,
          subtitle,
          description,
          image,
          button_text,
          button_link,
          sort_order,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          title.trim(),
          slug.trim(),
          subtitle,
          description,
          image,
          button_text,
          button_link,
          Number(sort_order) || 0,
          is_active !== false,
        ]
      );

      res.status(201).json({
        success: true,
        message: "کالکشن با موفقیت ایجاد شد",
        collection: result.rows[0],
      });
    } catch (error) {
      console.error("Create collection error:", error);

      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "این آدرس کالکشن قبلاً ثبت شده است",
        });
      }

      res.status(500).json({
        success: false,
        message: "خطا در ایجاد کالکشن",
      });
    }
  }
);


// ویرایش کالکشن
app.put(
  "/api/admin/collections/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        title,
        slug,
        subtitle = "",
        description = "",
        image = "",
        button_text = "مشاهده محصولات",
        button_link = "",
        sort_order = 0,
        is_active = true,
      } = req.body;

      if (!title?.trim() || !slug?.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان و آدرس کالکشن الزامی است",
        });
      }

      const result = await pool.query(
        `UPDATE collections
         SET
          title = $1,
          slug = $2,
          subtitle = $3,
          description = $4,
          image = $5,
          button_text = $6,
          button_link = $7,
          sort_order = $8,
          is_active = $9,
          updated_at = NOW()
         WHERE id = $10
         RETURNING *`,
        [
          title.trim(),
          slug.trim(),
          subtitle,
          description,
          image,
          button_text,
          button_link,
          Number(sort_order) || 0,
          is_active !== false,
          req.params.id,
        ]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "کالکشن موردنظر پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "کالکشن با موفقیت ویرایش شد",
        collection: result.rows[0],
      });
    } catch (error) {
      console.error("Update collection error:", error);

      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "این آدرس کالکشن قبلاً ثبت شده است",
        });
      }

      res.status(500).json({
        success: false,
        message: "خطا در ویرایش کالکشن",
      });
    }
  }
);


// حذف کالکشن
app.delete(
  "/api/admin/collections/:id",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `DELETE FROM collections
         WHERE id = $1
         RETURNING id`,
        [req.params.id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "کالکشن موردنظر پیدا نشد",
        });
      }

      res.json({
        success: true,
        message: "کالکشن با موفقیت حذف شد",
      });
    } catch (error) {
      console.error("Delete collection error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف کالکشن",
      });
    }
  }
);


// افزودن محصول به کالکشن
app.post(
  "/api/admin/collections/:id/products",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const { product_id, sort_order = 0 } = req.body;

      if (!product_id) {
        return res.status(400).json({
          success: false,
          message: "شناسه محصول الزامی است",
        });
      }

      const collectionCheck = await pool.query(
        "SELECT id FROM collections WHERE id = $1",
        [req.params.id]
      );

      if (collectionCheck.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "کالکشن موردنظر پیدا نشد",
        });
      }

      const productCheck = await pool.query(
        "SELECT id FROM products WHERE id = $1",
        [product_id]
      );

      if (productCheck.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "محصول موردنظر پیدا نشد",
        });
      }

      const result = await pool.query(
        `INSERT INTO collection_products
         (collection_id, product_id, sort_order)
         VALUES ($1, $2, $3)
         ON CONFLICT (collection_id, product_id)
         DO UPDATE SET sort_order = EXCLUDED.sort_order
         RETURNING *`,
        [
          req.params.id,
          product_id,
          Number(sort_order) || 0,
        ]
      );

      res.status(201).json({
        success: true,
        message: "محصول به کالکشن اضافه شد",
        item: result.rows[0],
      });
    } catch (error) {
      console.error("Add collection product error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در افزودن محصول به کالکشن",
      });
    }
  }
);


// حذف محصول از کالکشن
app.delete(
  "/api/admin/collections/:id/products/:productId",
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const result = await pool.query(
        `DELETE FROM collection_products
         WHERE collection_id = $1 AND product_id = $2
         RETURNING id`,
        [req.params.id, req.params.productId]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "این محصول در کالکشن وجود ندارد",
        });
      }

      res.json({
        success: true,
        message: "محصول از کالکشن حذف شد",
      });
    } catch (error) {
      console.error("Remove collection product error:", error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف محصول از کالکشن",
      });
    }
  }
);



// ==========================================
// DISCOUNTS API - POSHEN
// ==========================================

const discountAdminRead = [
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.view")
];

const discountAdminWrite = [
  authenticateAdminToken,
  requireAdmin,
  requirePermission("pages.update"),
  adminWriteLimiter
];

// تبدیل کد تخفیف به حروف بزرگ
const normalizeCouponCode = (code) =>
  String(code || "").trim().toUpperCase();


// ==========================================
// 1. دریافت اطلاعات کلی تخفیف‌ها
// ==========================================

app.get("/api/admin/discounts", discountAdminRead, async (req, res) => {
  try {
    const [products, campaigns, campaignProducts, coupons, shipping] =
      await Promise.all([
        pool.query(`
          SELECT pd.*, p.name AS product_name
          FROM product_discounts pd
          JOIN products p ON p.id = pd.product_id
          ORDER BY pd.created_at DESC
        `),

        pool.query(`
          SELECT *
          FROM discount_campaigns
          ORDER BY created_at DESC
        `),

        pool.query(`
          SELECT
            cpd.*,
            p.name AS product_name
          FROM campaign_product_discounts cpd
          JOIN products p ON p.id = cpd.product_id
          ORDER BY cpd.created_at DESC
        `),

        pool.query(`
          SELECT *
          FROM discount_coupons
          ORDER BY created_at DESC
        `),

        pool.query(`
          SELECT *
          FROM shipping_discount_settings
          WHERE id = 1
        `)
      ]);

    const campaignProductsMap = {};

    for (const item of campaignProducts.rows) {
      if (!campaignProductsMap[item.campaign_id]) {
        campaignProductsMap[item.campaign_id] = [];
      }

      campaignProductsMap[item.campaign_id].push(item);
    }

    const campaignsWithProducts = campaigns.rows.map((campaign) => ({
      ...campaign,
      products: campaignProductsMap[campaign.id] || []
    }));

    res.json({
      success: true,
      productDiscounts: products.rows,
      campaigns: campaignsWithProducts,
      coupons: coupons.rows,
      shipping: shipping.rows[0] || null
    });

  } catch (error) {
    console.error("Discounts GET error:", error);

    res.status(500).json({
      success: false,
      message: "خطا در دریافت تخفیف‌ها"
    });
  }
});



// ==========================================
// 2. تخفیف مستقیم محصولات
// ==========================================

// ثبت تخفیف محصول
app.post("/api/admin/discounts/products", discountAdminWrite, async (req, res) => {
  try {
    const {
      product_id,
      discount_type,
      discount_value,
      campaign_id,
      starts_at,
      ends_at,
      is_active
    } = req.body;

    if (
      !product_id ||
      !["percent", "fixed"].includes(discount_type) ||
      !Number.isFinite(Number(discount_value)) ||
      Number(discount_value) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات تخفیف معتبر نیست"
      });
    }

    if (discount_type === "percent" && Number(discount_value) > 100) {
      return res.status(400).json({
        success: false,
        message: "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد"
      });
    }

    const product = await pool.query(
      "SELECT id FROM products WHERE id = $1",
      [product_id]
    );

    if (!product.rows.length) {
      return res.status(404).json({
        success: false,
        message: "محصول پیدا نشد"
      });
    }

    if (campaign_id) {
      const campaign = await pool.query(
        "SELECT id FROM discount_campaigns WHERE id = $1",
        [campaign_id]
      );

      if (!campaign.rows.length) {
        return res.status(404).json({
          success: false,
          message: "جشنواره پیدا نشد"
        });
      }
    }

    const result = await pool.query(`
      INSERT INTO product_discounts
      (
        product_id, discount_type, discount_value,
        campaign_id, starts_at, ends_at, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      ON CONFLICT (product_id)
      DO UPDATE SET
        discount_type = EXCLUDED.discount_type,
        discount_value = EXCLUDED.discount_value,
        campaign_id = EXCLUDED.campaign_id,
        starts_at = EXCLUDED.starts_at,
        ends_at = EXCLUDED.ends_at,
        is_active = EXCLUDED.is_active,
        updated_at = NOW()
      RETURNING *
    `, [
      product_id,
      discount_type,
      discount_value,
      campaign_id || null,
      starts_at || null,
      ends_at || null,
      is_active !== false
    ]);

    res.json({
      success: true,
      message: "تخفیف محصول ذخیره شد",
      discount: result.rows[0]
    });

  } catch (error) {
    console.error("Product discount error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در ثبت تخفیف محصول"
    });
  }
});


// حذف تخفیف محصول
app.delete(
  "/api/admin/discounts/products/:id",
  discountAdminWrite,
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM product_discounts WHERE id = $1 RETURNING id",
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "تخفیف پیدا نشد"
        });
      }

      res.json({
        success: true,
        message: "تخفیف محصول حذف شد"
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف تخفیف"
      });
    }
  }
);


// ==========================================
// 3. جشنواره‌ها
// ==========================================

// ثبت جشنواره
// اعتبارسنجی محصولات و تخفیف‌های جشنواره
async function validateCampaignProducts(products, client) {
  if (!Array.isArray(products)) {
    throw new Error("لیست محصولات جشنواره باید آرایه باشد");
  }

  const normalizedProducts = [];
  const productIds = new Set();

  for (const item of products) {
    const productId = Number(item.product_id);
    const discountValue = Number(item.discount_value);
    const discountType = item.discount_type;

    if (
      !Number.isInteger(productId) ||
      productId <= 0 ||
      productIds.has(productId) ||
      !["percent", "fixed"].includes(discountType) ||
      !Number.isFinite(discountValue) ||
      discountValue <= 0 ||
      (discountType === "percent" && discountValue > 100)
    ) {
      throw new Error("اطلاعات تخفیف یکی از محصولات معتبر نیست");
    }

    productIds.add(productId);

    normalizedProducts.push({
      product_id: productId,
      discount_type: discountType,
      discount_value: discountValue
    });
  }

  if (normalizedProducts.length > 0) {
    const existingProducts = await client.query(
      `SELECT id FROM products WHERE id = ANY($1::int[])`,
      [[...productIds]]
    );

    if (existingProducts.rows.length !== normalizedProducts.length) {
      throw new Error("یکی از محصولات انتخاب‌شده پیدا نشد");
    }
  }

  return normalizedProducts;
}



// ثبت جشنواره
app.post("/api/admin/discounts/campaigns", discountAdminWrite, async (req, res) => {
  const client = await pool.connect();

  try {
    const {
      title,
      description,
      starts_at,
      ends_at,
      banner_id,
      collection_id,
      is_active,
      display_type = "none",
      banner_image = null
    } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "عنوان جشنواره الزامی است"
      });
    }

    if (!["none", "banner", "collection"].includes(display_type)) {
      return res.status(400).json({
        success: false,
        message: "محل نمایش جشنواره معتبر نیست"
      });
    }

    if (
      starts_at &&
      ends_at &&
      new Date(starts_at) >= new Date(ends_at)
    ) {
      return res.status(400).json({
        success: false,
        message: "تاریخ پایان باید بعد از تاریخ شروع باشد"
      });
    }

    let campaignProducts;

    try {
      campaignProducts = await validateCampaignProducts(
        req.body.products || [],
        client
      );
    } catch (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError.message
      });
    }

    await client.query("BEGIN");

    const result = await client.query(`
      INSERT INTO discount_campaigns
      (
        title,
        description,
        starts_at,
        ends_at,
        banner_id,
        collection_id,
        is_active,
        display_type,
        banner_image
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      title.trim(),
      description || "",
      starts_at || null,
      ends_at || null,
      banner_id || null,
      collection_id || null,
      is_active !== false,
      display_type,
      banner_image || null
    ]);

    const campaign = result.rows[0];

    for (const item of campaignProducts) {
      await client.query(`
        INSERT INTO campaign_product_discounts
        (
          campaign_id,
          product_id,
          discount_type,
          discount_value
        )
        VALUES ($1, $2, $3, $4)
      `, [
        campaign.id,
        item.product_id,
        item.discount_type,
        item.discount_value
      ]);
    }

    await client.query("COMMIT");

    return res.json({
      success: true,
      message: "جشنواره ایجاد شد",
      campaign
    });

  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Campaign create error:", error);

    return res.status(500).json({
      success: false,
      message: "خطا در ایجاد جشنواره"
    });
  } finally {
    client.release();
  }
});


// ویرایش جشنواره
app.put(
  "/api/admin/discounts/campaigns/:id",
  discountAdminWrite,
  async (req, res) => {
    const client = await pool.connect();

    try {
      const {
        title,
        description,
        starts_at,
        ends_at,
        banner_id,
        collection_id,
        is_active,
        display_type = "none",
        banner_image = null
      } = req.body;

      if (!title || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "عنوان جشنواره الزامی است"
        });
      }

      if (!["none", "banner", "collection"].includes(display_type)) {
        return res.status(400).json({
          success: false,
          message: "محل نمایش جشنواره معتبر نیست"
        });
      }

      if (
        starts_at &&
        ends_at &&
        new Date(starts_at) >= new Date(ends_at)
      ) {
        return res.status(400).json({
          success: false,
          message: "تاریخ پایان باید بعد از تاریخ شروع باشد"
        });
      }

      const hasProducts = Object.prototype.hasOwnProperty.call(
        req.body,
        "products"
      );

      let campaignProducts = [];

      if (hasProducts) {
        try {
          campaignProducts = await validateCampaignProducts(
            req.body.products,
            client
          );
        } catch (validationError) {
          return res.status(400).json({
            success: false,
            message: validationError.message
          });
        }
      }

      await client.query("BEGIN");

      const result = await client.query(`
        UPDATE discount_campaigns
        SET
          title = $1,
          description = $2,
          starts_at = $3,
          ends_at = $4,
          banner_id = $5,
          collection_id = $6,
          is_active = $7,
          display_type = $8,
          banner_image = $9,
          updated_at = NOW()
        WHERE id = $10
        RETURNING *
      `, [
        title.trim(),
        description || "",
        starts_at || null,
        ends_at || null,
        banner_id || null,
        collection_id || null,
        is_active !== false,
        display_type,
        banner_image || null,
        req.params.id
      ]);

      if (!result.rows.length) {
        await client.query("ROLLBACK");

        return res.status(404).json({
          success: false,
          message: "جشنواره پیدا نشد"
        });
      }

      // فقط وقتی products ارسال شده باشد،
      // محصولات قبلی با لیست جدید جایگزین می‌شوند.
      if (hasProducts) {
        await client.query(
          `DELETE FROM campaign_product_discounts WHERE campaign_id = $1`,
          [req.params.id]
        );

        for (const item of campaignProducts) {
          await client.query(`
            INSERT INTO campaign_product_discounts
            (
              campaign_id,
              product_id,
              discount_type,
              discount_value
            )
            VALUES ($1, $2, $3, $4)
          `, [
            req.params.id,
            item.product_id,
            item.discount_type,
            item.discount_value
          ]);
        }
      }

      await client.query("COMMIT");

      return res.json({
        success: true,
        message: "جشنواره ویرایش شد",
        campaign: result.rows[0]
      });

    } catch (error) {
      await client.query("ROLLBACK");

      console.error("Campaign update error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در ویرایش جشنواره"
      });
    } finally {
      client.release();
    }
  }
);

// حذف جشنواره
app.delete(
  "/api/admin/discounts/campaigns/:id",
  discountAdminWrite,
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM discount_campaigns WHERE id = $1 RETURNING id",
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "جشنواره پیدا نشد"
        });
      }

      res.json({
        success: true,
        message: "جشنواره حذف شد"
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف جشنواره"
      });
    }
  }
);


app.post(
  "/api/admin/discounts/campaigns/upload-banner",
  discountAdminWrite, adminImageUploadLimiter,
  upload.single("image"), validateUploadedImages,
  async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "لطفاً تصویر بنر را انتخاب کن"
        });
      }

      const imageUrl = `/uploads/${req.file.filename}`;
      console.log("Uploaded banner:", req.file.filename, req.file.path);

      res.json({
        success: true,
        message: "تصویر بنر با موفقیت آپلود شد",
        image: imageUrl
      });
    } catch (error) {
      console.error("Campaign banner upload error:", error);

      res.status(500).json({
        success: false,
        message: "خطا در آپلود تصویر بنر"
      });
    }
  }
);


app.post(
  "/api/admin/upload",
  authenticateAdminToken,
  requireAdmin, adminImageUploadLimiter,
  upload.array("images", 10),
  validateUploadedImages,
  async (req, res) => {
    try {
      if (!req.files || req.files.length === 0) {
        return res.status(400).json({
          success: false,
          message: "لطفاً تصویر را انتخاب کن",
        });
      }

      const images = req.files.map((file) => ({
        url: `/uploads/${file.filename}`,
      }));

      return res.json({
        success: true,
        message: "تصاویر با موفقیت آپلود شدند",
        images,
      });
    } catch (error) {
      console.error("Collection image upload error:", error);

      if (req.files) {
        await Promise.all(
          req.files.map((file) =>
            fsp.unlink(file.path).catch(() => {})
          )
        );
      }

      return res.status(500).json({
        success: false,
        message: "خطا در آپلود تصویر",
      });
    }
  }
);


// دریافت جشنواره‌های فعال برای نمایش در سایت
app.get("/api/campaigns/featured", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        dc.id,
        dc.title,
        dc.description,
        dc.starts_at,
        dc.ends_at,
        dc.display_type,
        dc.banner_id,
        dc.collection_id,

        COALESCE(dc.banner_image, hb.image) AS banner_image,
        hb.title AS banner_title,
        hb.subtitle AS banner_subtitle,
        hb.description AS banner_description,
        hb.button_text AS banner_button_text,

        c.image AS collection_image,
        c.slug AS collection_slug,
        c.title AS collection_title,
        c.subtitle AS collection_subtitle,

        COALESCE(
          JSON_AGG(
            JSON_BUILD_OBJECT(
              'product_id', cpd.product_id,
              'discount_type', cpd.discount_type,
              'discount_value', cpd.discount_value
            )
          ) FILTER (WHERE cpd.product_id IS NOT NULL),
          '[]'::json
        ) AS products

      FROM discount_campaigns dc

      LEFT JOIN homepage_banners hb
        ON hb.id = dc.banner_id

      LEFT JOIN collections c
        ON c.id = dc.collection_id

      LEFT JOIN campaign_product_discounts cpd
        ON cpd.campaign_id = dc.id

      WHERE
        dc.is_active = TRUE
        AND dc.display_type IN ('banner', 'collection')
        AND (dc.starts_at IS NULL OR dc.starts_at <= NOW())
        AND (dc.ends_at IS NULL OR dc.ends_at >= NOW())

      GROUP BY
        dc.id,
        hb.id,
        c.id

      ORDER BY dc.id DESC
    `);

    res.json({
      success: true,
      campaigns: result.rows
    });

  } catch (error) {
    console.error("Get featured campaigns error:", error);

    res.status(500).json({
      success: false,
      message: "خطا در دریافت جشنواره‌ها"
    });
  }
});


// ==========================================
// 4. کدهای تخفیف
// ==========================================

// ایجاد کد تخفیف
app.post("/api/admin/discounts/coupons", discountAdminWrite, async (req, res) => {
  try {
    const {
      code,
      discount_type,
      discount_value,
      min_order_amount,
      max_discount_amount,
      usage_limit,
      starts_at,
      ends_at,
      is_active
    } = req.body;

    const normalizedCode = normalizeCouponCode(code);

    if (
      !normalizedCode ||
      !["percent", "fixed"].includes(discount_type) ||
      !Number.isFinite(Number(discount_value)) ||
      Number(discount_value) <= 0
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات کد تخفیف معتبر نیست"
      });
    }

    if (discount_type === "percent" && Number(discount_value) > 100) {
      return res.status(400).json({
        success: false,
        message: "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد"
      });
    }

    if (
      starts_at &&
      ends_at &&
      new Date(starts_at) >= new Date(ends_at)
    ) {
      return res.status(400).json({
        success: false,
        message: "تاریخ پایان باید بعد از تاریخ شروع باشد"
      });
    }

    const result = await pool.query(`
      INSERT INTO discount_coupons
      (
        code, discount_type, discount_value,
        min_order_amount, max_discount_amount,
        usage_limit, starts_at, ends_at, is_active
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *
    `, [
      normalizedCode,
      discount_type,
      discount_value,
      min_order_amount || 0,
      max_discount_amount || null,
      usage_limit || null,
      starts_at || null,
      ends_at || null,
      is_active !== false
    ]);

    res.json({
      success: true,
      message: "کد تخفیف ایجاد شد",
      coupon: result.rows[0]
    });

  } catch (error) {
    console.error("Coupon create error:", error);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "این کد تخفیف قبلاً ثبت شده است"
      });
    }

    res.status(500).json({
      success: false,
      message: "خطا در ایجاد کد تخفیف"
    });
  }
});


// ویرایش کد تخفیف
app.put(
  "/api/admin/discounts/coupons/:id",
  discountAdminWrite,
  async (req, res) => {
    try {
      const {
        code,
        discount_type,
        discount_value,
        min_order_amount,
        max_discount_amount,
        usage_limit,
        starts_at,
        ends_at,
        is_active
      } = req.body;

      const normalizedCode = normalizeCouponCode(code);

      if (
        !normalizedCode ||
        !["percent", "fixed"].includes(discount_type) ||
        !Number.isFinite(Number(discount_value)) ||
        Number(discount_value) <= 0
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات کد تخفیف معتبر نیست"
        });
      }

      if (discount_type === "percent" && Number(discount_value) > 100) {
        return res.status(400).json({
          success: false,
          message: "درصد تخفیف نمی‌تواند بیشتر از ۱۰۰ باشد"
        });
      }

      if (
        starts_at &&
        ends_at &&
        new Date(starts_at) >= new Date(ends_at)
      ) {
        return res.status(400).json({
          success: false,
          message: "تاریخ پایان باید بعد از تاریخ شروع باشد"
        });
      }

      const result = await pool.query(`
        UPDATE discount_coupons
        SET
          code = $1,
          discount_type = $2,
          discount_value = $3,
          min_order_amount = $4,
          max_discount_amount = $5,
          usage_limit = $6,
          starts_at = $7,
          ends_at = $8,
          is_active = $9
        WHERE id = $10
        RETURNING *
      `, [
        normalizedCode,
        discount_type,
        discount_value,
        min_order_amount || 0,
        max_discount_amount || null,
        usage_limit || null,
        starts_at || null,
        ends_at || null,
        is_active !== false,
        req.params.id
      ]);

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "کد تخفیف پیدا نشد"
        });
      }

      res.json({
        success: true,
        message: "کد تخفیف ویرایش شد",
        coupon: result.rows[0]
      });

    } catch (error) {
      console.error(error);

      if (error.code === "23505") {
        return res.status(409).json({
          success: false,
          message: "این کد تخفیف قبلاً ثبت شده است"
        });
      }

      res.status(500).json({
        success: false,
        message: "خطا در ویرایش کد تخفیف"
      });
    }
  }
);


// حذف کد تخفیف
app.delete(
  "/api/admin/discounts/coupons/:id",
  discountAdminWrite,
  async (req, res) => {
    try {
      const result = await pool.query(
        "DELETE FROM discount_coupons WHERE id = $1 RETURNING id",
        [req.params.id]
      );

      if (!result.rows.length) {
        return res.status(404).json({
          success: false,
          message: "کد تخفیف پیدا نشد"
        });
      }

      res.json({
        success: true,
        message: "کد تخفیف حذف شد"
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({
        success: false,
        message: "خطا در حذف کد تخفیف"
      });
    }
  }
);


// ==========================================
// 5. تنظیمات ارسال رایگان
// ==========================================
// دریافت تنظیمات ارسال
app.get("/api/admin/discounts/shipping", discountAdminRead, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT *
      FROM shipping_discount_settings
      WHERE id = 1
    `);

    res.json({
      success: true,
      shipping: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "خطا در دریافت تنظیمات ارسال"
    });
  }
});

// ویرایش تنظیمات ارسال
app.put("/api/admin/discounts/shipping", discountAdminWrite, async (req, res) => {
  try {
    const {
      is_active,
      min_order_amount,
      shipping_cost
    } = req.body;

    if (
      !Number.isFinite(Number(min_order_amount)) ||
      Number(min_order_amount) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "مبلغ حداقل سفارش معتبر نیست"
      });
    }

    if (
      !Number.isFinite(Number(shipping_cost)) ||
      Number(shipping_cost) < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "هزینه ارسال معتبر نیست"
      });
    }

    const result = await pool.query(`
      INSERT INTO shipping_discount_settings
        (id, is_active, min_order_amount, shipping_cost, updated_at)
      VALUES (1, $1, $2, $3, NOW())
      ON CONFLICT (id)
      DO UPDATE SET
        is_active = EXCLUDED.is_active,
        min_order_amount = EXCLUDED.min_order_amount,
        shipping_cost = EXCLUDED.shipping_cost,
        updated_at = NOW()
      RETURNING *
    `, [
      is_active === true,
      min_order_amount,
      shipping_cost
    ]);

    res.json({
      success: true,
      message: "تنظیمات ارسال ذخیره شد",
      shipping: result.rows[0]
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      success: false,
      message: "خطا در ذخیره تنظیمات ارسال"
    });
  }
});

// دریافت تنظیمات ارسال برای صفحه فروشگاه
app.get("/api/shipping-settings", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT is_active, min_order_amount, shipping_cost
      FROM shipping_discount_settings
      WHERE id = 1
      LIMIT 1
    `);

    const shipping = result.rows[0];

    if (!shipping) {
      return res.status(404).json({
        success: false,
        message: "تنظیمات ارسال ثبت نشده است"
      });
    }

    res.json({
      success: true,
      shipping
    });
  } catch (error) {
    console.error("Shipping settings error:", error);

    res.status(500).json({
      success: false,
      message: "دریافت تنظیمات ارسال انجام نشد"
    });
  }
});

// ==========================================
// 6. بررسی اعتبار کد تخفیف برای مشتری
// ==========================================

app.post("/api/discounts/validate-coupon", couponValidationLimiter,
 async (req, res) => {
  try {
    const code = normalizeCouponCode(req.body.code);
    const orderAmount = Number(req.body.order_amount);

    if (
      !code ||
      !Number.isFinite(orderAmount) ||
      orderAmount < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "اطلاعات درخواست معتبر نیست"
      });
    }

    const result = await pool.query(`
      SELECT *
      FROM discount_coupons
      WHERE code = $1
        AND is_active = TRUE
        AND (starts_at IS NULL OR starts_at <= NOW())
        AND (ends_at IS NULL OR ends_at >= NOW())
        AND (usage_limit IS NULL OR usage_count < usage_limit)
      LIMIT 1
    `, [code]);

    if (!result.rows.length) {
      return res.status(404).json({
        success: false,
        message: "کد تخفیف نامعتبر یا منقضی شده است"
      });
    }

    const coupon = result.rows[0];

    if (orderAmount < Number(coupon.min_order_amount)) {
      return res.status(400).json({
        success: false,
        message: "مبلغ سفارش به حداقل مبلغ استفاده از کد تخفیف نرسیده است"
      });
    }

    let discountAmount = 0;

    if (coupon.discount_type === "percent") {
      discountAmount = orderAmount * Number(coupon.discount_value) / 100;
    } else {
      discountAmount = Number(coupon.discount_value);
    }

    if (coupon.max_discount_amount) {
      discountAmount = Math.min(
        discountAmount,
        Number(coupon.max_discount_amount)
      );
    }

    discountAmount = Math.min(discountAmount, orderAmount);

    res.json({
      success: true,
      message: "کد تخفیف معتبر است",
      coupon: {
        id: coupon.id,
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: coupon.discount_value
      },
      discount_amount: Math.round(discountAmount),
      final_amount: Math.max(0, orderAmount - Math.round(discountAmount))
    });

  } catch (error) {
    console.error("Coupon validation error:", error);
    res.status(500).json({
      success: false,
      message: "خطا در بررسی کد تخفیف"
    });
  }
});



/* ==========================================
   تنظیمات هدر، لوگو و منوهای سایت
========================================== */

// دریافت تنظیمات هدر برای نمایش در سایت
app.get("/api/homepage/header-settings", async (req, res) => {
  try {
    const [settingsResult, menuResult] = await Promise.all([
      pool.query(`
        SELECT logo_type, logo_text, logo_image_url, logo_size
        FROM homepage_header_settings
        ORDER BY id ASC
        LIMIT 1
      `),
      pool.query(`
        SELECT id, parent_id, label, link, menu_group,
               sort_order, is_active
        FROM homepage_menu_items
        WHERE is_active = TRUE
        ORDER BY sort_order ASC, id ASC
      `)
    ]);

    const settings = settingsResult.rows[0] || {
      logo_type: "text",
      logo_text: "poshen",
      logo_image_url: null,
      logo_size: "medium"
    };

    const rows = menuResult.rows;

    function buildTree(parentId = null) {
      return rows
        .filter(item => item.parent_id === parentId)
        .map(item => ({
          ...item,
          children: buildTree(item.id)
        }));
    }

    res.json({
      success: true,
      settings,
      menu: buildTree()
    });

  } catch (error) {
    console.error("Homepage header settings error:", error);

    res.status(500).json({
      success: false,
      message: "دریافت تنظیمات هدر انجام نشد"
    });
  }
});


// دریافت همه تنظیمات هدر در پنل مدیریت
app.get(
  "/api/admin/homepage/header-settings",
  authenticateAdminToken,
  requirePermission("pages.view"),
  async (req, res) => {
    try {
      const [settingsResult, menuResult] = await Promise.all([
        pool.query(`
          SELECT *
          FROM homepage_header_settings
          ORDER BY id ASC
          LIMIT 1
        `),
        pool.query(`
          SELECT *
          FROM homepage_menu_items
          ORDER BY menu_group ASC, sort_order ASC, id ASC
        `)
      ]);

      res.json({
        success: true,
        settings: settingsResult.rows[0] || null,
        menu: menuResult.rows
      });

    } catch (error) {
      console.error("Admin header settings error:", error);

      res.status(500).json({
        success: false,
        message: "دریافت تنظیمات هدر انجام نشد"
      });
    }
  }
);


// ذخیره تنظیمات لوگو
app.put(
  "/api/admin/homepage/header-settings",
  authenticateAdminToken,
  requirePermission("pages.update"), adminImageUploadLimiter,
  upload.single("logo"), validateUploadedImages,
  async (req, res) => {
    try {
      const logo_type = req.body.logo_type;
      const logo_size = req.body.logo_size || "medium";

      const logo_text =
        typeof req.body.logo_text === "string"
          ? req.body.logo_text.trim()
          : "";

      if (!["text", "image"].includes(logo_type)) {
        return res.status(400).json({
          success: false,
          message: "نوع لوگو معتبر نیست"
        });
      }

      if (!["small", "medium", "large"].includes(logo_size)) {
        return res.status(400).json({
          success: false,
          message: "اندازه لوگو معتبر نیست"
        });
      }

      if (logo_type === "text" && !logo_text) {
        return res.status(400).json({
          success: false,
          message: "متن لوگو را وارد کنید"
        });
      }

      const oldResult = await pool.query(`
        SELECT logo_image_url
        FROM homepage_header_settings
        ORDER BY id ASC
        LIMIT 1
      `);

      const oldImage = oldResult.rows[0]?.logo_image_url || null;

      const logo_image_url = req.file
        ? `/uploads/${req.file.filename}`
        : oldImage;

      if (logo_type === "image" && !logo_image_url) {
        return res.status(400).json({
          success: false,
          message: "برای لوگوی تصویری ابتدا تصویر انتخاب کنید"
        });
      }

      const result = await pool.query(`
        INSERT INTO homepage_header_settings
          (id, logo_type, logo_text, logo_image_url, logo_size, updated_at)
        VALUES (1, $1, $2, $3, $4, NOW())
        ON CONFLICT (id)
        DO UPDATE SET
          logo_type = EXCLUDED.logo_type,
          logo_text = EXCLUDED.logo_text,
          logo_image_url = EXCLUDED.logo_image_url,
          logo_size = EXCLUDED.logo_size,
          updated_at = NOW()
        RETURNING *
      `, [
        logo_type,
        logo_text || "poshen",
        logo_image_url,
        logo_size
      ]);

      res.json({
        success: true,
        message: "تنظیمات لوگو ذخیره شد",
        settings: result.rows[0]
      });

    } catch (error) {
      console.error("Save header settings error:", error);

      res.status(500).json({
        success: false,
        message: "ذخیره تنظیمات لوگو انجام نشد"
      });
    }
  }
);


// افزودن آیتم جدید به منو
app.post(
  "/api/admin/homepage/menu",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const {
        parent_id = null,
        label,
        link = "/",
        menu_group = "main",
        sort_order = 0,
        is_active = true
      } = req.body;

      const validGroups = ["main", "products", "categories"];

      if (
        typeof label !== "string" ||
        !label.trim() ||
        typeof link !== "string" ||
        !link.trim() ||
        !validGroups.includes(menu_group) ||
        !Number.isFinite(Number(sort_order))
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات آیتم منو معتبر نیست"
        });
      }

      if (parent_id !== null) {
        const parent = await pool.query(
          "SELECT id FROM homepage_menu_items WHERE id = $1",
          [Number(parent_id)]
        );

        if (!Number.isInteger(Number(parent_id)) || !parent.rowCount) {
          return res.status(400).json({
            success: false,
            message: "آیتم والد معتبر نیست"
          });
        }
      }

      const result = await pool.query(`
        INSERT INTO homepage_menu_items
          (parent_id, label, link, menu_group, sort_order, is_active)
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
      `, [
        parent_id === null ? null : Number(parent_id),
        label.trim(),
        link.trim(),
        menu_group,
        Number(sort_order),
        is_active === true
      ]);

      res.status(201).json({
        success: true,
        message: "آیتم منو اضافه شد",
        item: result.rows[0]
      });

    } catch (error) {
      console.error("Add menu item error:", error);

      res.status(500).json({
        success: false,
        message: "افزودن آیتم منو انجام نشد"
      });
    }
  }
);


// ویرایش آیتم منو
app.put(
  "/api/admin/homepage/menu/:id",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "شناسه آیتم معتبر نیست"
        });
      }

      const {
        parent_id = null,
        label,
        link = "/",
        menu_group = "main",
        sort_order = 0,
        is_active = true
      } = req.body;

      const validGroups = ["main", "products", "categories"];

      if (
        typeof label !== "string" ||
        !label.trim() ||
        typeof link !== "string" ||
        !link.trim() ||
        !validGroups.includes(menu_group) ||
        !Number.isFinite(Number(sort_order))
      ) {
        return res.status(400).json({
          success: false,
          message: "اطلاعات آیتم منو معتبر نیست"
        });
      }

      if (parent_id !== null) {
        const parentId = Number(parent_id);

        if (
          !Number.isInteger(parentId) ||
          parentId <= 0 ||
          parentId === id
        ) {
          return res.status(400).json({
            success: false,
            message: "آیتم والد معتبر نیست"
          });
        }

        const parent = await pool.query(
          "SELECT id FROM homepage_menu_items WHERE id = $1",
          [parentId]
        );

        if (!parent.rowCount) {
          return res.status(400).json({
            success: false,
            message: "آیتم والد پیدا نشد"
          });
        }
      }

      const result = await pool.query(`
        UPDATE homepage_menu_items
        SET
          parent_id = $1,
          label = $2,
          link = $3,
          menu_group = $4,
          sort_order = $5,
          is_active = $6,
          updated_at = NOW()
        WHERE id = $7
        RETURNING *
      `, [
        parent_id === null ? null : Number(parent_id),
        label.trim(),
        link.trim(),
        menu_group,
        Number(sort_order),
        is_active === true,
        id
      ]);

      if (!result.rowCount) {
        return res.status(404).json({
          success: false,
          message: "آیتم منو پیدا نشد"
        });
      }

      res.json({
        success: true,
        message: "آیتم منو ویرایش شد",
        item: result.rows[0]
      });

    } catch (error) {
      console.error("Update menu item error:", error);

      res.status(500).json({
        success: false,
        message: "ویرایش آیتم منو انجام نشد"
      });
    }
  }
);


// حذف آیتم منو و زیرمجموعه‌های آن
app.delete(
  "/api/admin/homepage/menu/:id",
  authenticateAdminToken,
  requirePermission("pages.update"),
  async (req, res) => {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          success: false,
          message: "شناسه آیتم معتبر نیست"
        });
      }

      const result = await pool.query(
        "DELETE FROM homepage_menu_items WHERE id = $1 RETURNING id",
        [id]
      );

      if (!result.rowCount) {
        return res.status(404).json({
          success: false,
          message: "آیتم منو پیدا نشد"
        });
      }

      res.json({
        success: true,
        message: "آیتم منو حذف شد"
      });

    } catch (error) {
      console.error("Delete menu item error:", error);

      res.status(500).json({
        success: false,
        message: "حذف آیتم منو انجام نشد"
      });
    }
  }
);


// ========================================
// دریافت تاریخچه فعالیت مدیران
// ========================================

app.get(
  "/api/admin/activity",
  authenticateAdminToken,
  requirePermission("activity.view"),
  async (req, res) => {
    try {
      const page = Math.max(
        1,
        parseInt(req.query.page, 10) || 1
      );

      const limit = Math.min(
        100,
        Math.max(1, parseInt(req.query.limit, 10) || 20)
      );

      const offset = (page - 1) * limit;

      const { adminId, method, statusCode } = req.query;

      const conditions = [];
      const values = [];

      if (adminId) {
        const parsedAdminId = Number(adminId);

        if (!Number.isInteger(parsedAdminId) || parsedAdminId <= 0) {
          return res.status(400).json({
            success: false,
            message: "شناسه مدیر معتبر نیست",
          });
        }

        values.push(parsedAdminId);
        conditions.push(`l.admin_id = $${values.length}`);
      }

      if (method) {
        const allowedMethods = ["GET", "POST", "PUT", "PATCH", "DELETE"];

        const normalizedMethod = method.toUpperCase();

        if (!allowedMethods.includes(normalizedMethod)) {
          return res.status(400).json({
            success: false,
            message: "نوع درخواست معتبر نیست",
          });
        }

        values.push(normalizedMethod);
        conditions.push(`l.method = $${values.length}`);
      }

      if (statusCode) {
        const parsedStatus = Number(statusCode);

        if (!Number.isInteger(parsedStatus) || parsedStatus < 100 || parsedStatus > 599) {
          return res.status(400).json({
            success: false,
            message: "کد وضعیت معتبر نیست",
          });
        }

        values.push(parsedStatus);
        conditions.push(`l.status_code = $${values.length}`);
      }

      const whereClause = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";

      const countResult = await pool.query(
        `SELECT COUNT(*)::INTEGER AS total
         FROM admin_activity_logs l
         ${whereClause}`,
        values
      );

      const total = countResult.rows[0].total;

      const logsResult = await pool.query(
        `SELECT
           l.id,
           l.admin_id,
           a.full_name,
           a.username,
           l.action,
           l.method,
           l.endpoint,
           l.status_code,
           l.ip_address,
           l.user_agent,
           l.details,
           l.created_at
         FROM admin_activity_logs l
         LEFT JOIN admin_users a ON a.id = l.admin_id
         ${whereClause}
         ORDER BY l.created_at DESC, l.id DESC
         LIMIT $${values.length + 1}
         OFFSET $${values.length + 2}`,
        [...values, limit, offset]
      );

      return res.status(200).json({
        success: true,
        logs: logsResult.rows,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      });
    } catch (error) {
      console.error("Get admin activity error:", error);

      return res.status(500).json({
        success: false,
        message: "خطا در دریافت تاریخچه فعالیت‌ها",
      });
    }
  }
);





// ========================================
// مسیرهای ناموجود (404)
// ========================================

app.use((req, res) => {
  return res.status(404).json({
    success: false,
    message: "مسیر موردنظر پیدا نشد",
    path: req.originalUrl,
  });
});

// ========================================
// مدیریت خطاهای عمومی سرور
// ========================================

app.use((error, req, res, next) => {
  console.error("Unhandled server error:", error);

  if (res.headersSent) {
    return next(error);
  }

  return res.status(500).json({
    success: false,
    message: "خطای داخلی سرور رخ داده است",
  });
});


// بررسی پرداخت‌های منقضی‌شده، هر یک دقیقه

const paymentExpiryInterval = setInterval(() => {
  expirePendingPayments().catch((error) => {
    console.error("خطا در بررسی پرداخت‌های منقضی‌شده:", error);
  });
}, 60 * 1000);


if (typeof paymentExpiryInterval.unref === "function") {
  paymentExpiryInterval.unref();
}

// یک بار هم هنگام شروع سرور بررسی می‌کنیم.
expirePendingPayments();




// ========================================
// راه‌اندازی سرور
// ========================================

const server = app.listen(PORT, () => {
  console.log(`Poshen backend is running on port ${PORT}`);
});


// ========================================
// مدیریت خاموش شدن سرور
// ========================================

let isShuttingDown = false;

async function gracefulShutdown(signal) {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`${signal} received. Shutting down server...`);

  // توقف تایمر بررسی پرداخت‌ها
  clearInterval(paymentExpiryInterval);

  server.close(async (error) => {
    if (error) {
      console.error("Error while closing HTTP server:", error);
      process.exitCode = 1;
    }

    try {
      await pool.end();
      console.log("Database connection pool closed.");
    } catch (dbError) {
      console.error("Error while closing database pool:", dbError);
      process.exitCode = 1;
    }

    process.exit();
  });
}

process.on("SIGINT", () => {
  gracefulShutdown("SIGINT");
});

process.on("SIGTERM", () => {
  gracefulShutdown("SIGTERM");
});



// ========================================
// مدیریت خطاهای پیش‌بینی‌نشده
// ========================================

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);

  gracefulShutdown("uncaughtException");
});