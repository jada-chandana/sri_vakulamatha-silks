
import db from "../config/db.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "crypto";
import transporter from "../utils/emailTransporter.js";
export const signup = async (req, res) => {
  try {
    const { name, email, phone, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required"
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters"
      });
    }

    const [existingUsers] = await db.query(
      "SELECT id FROM users WHERE email = ?",
      [email]
    );

    if (existingUsers.length > 0) {
      return res.status(409).json({
        success: false,
        message: "Email already registered"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const [result] = await db.query(
      "INSERT INTO users (name, email, phone, password) VALUES (?, ?, ?, ?)",
      [name.trim(), email.trim().toLowerCase(), phone || null, hashedPassword]
    );

    const token = jwt.sign(
      { id: result.insertId },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.status(201).json({
      success: true,
      message: "Account created successfully",
      token,
      user: {
        id: result.insertId,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone || null
      }
    });

  } catch (error) {
    console.error("Signup error:", error.message);
    res.status(500).json({
      success: false,
      message: "Signup failed"
    });
  }
};


export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required"
      });
    }

    const [users] = await db.query(
      "SELECT * FROM users WHERE email = ?",
      [email.trim().toLowerCase()]
    );

    if (users.length === 0) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const user = users[0];

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password"
      });
    }

    const role = user.role || "customer";

    const token = jwt.sign(
      {
        id: user.id,
        role: role
      },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: role
      }
    });

  } catch (error) {
    console.error("Login error:", error.message);

    res.status(500).json({
      success: false,
      message: "Login failed"
    });
  }
};


export const getProfile = async (req, res) => {
  try {
    const [users] = await db.query(
      "SELECT id, name, email, phone, created_at FROM users WHERE id = ?",
      [req.user.id]
    );

    if (users.length === 0) {
      return res.status(404).json({
        success: false,
        message: "User not found"
      });
    }

    res.json({
      success: true,
      user: users[0]
    });

  } catch (error) {
    console.error("Profile error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch profile"
    });
  }
};


const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

// ================= SEND RESET OTP =================

export const sendResetOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();

    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Please enter your registered email"
      });
    }

    const [users] = await db.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    // Generic response prevents account enumeration.
    const genericMessage =
      "If this email is registered, an OTP will be sent.";

    if (users.length === 0) {
      return res.status(200).json({
        success: true,
        message: genericMessage
      });
    }

    // Rate limit: one OTP request per 10 minutes.
    const [recentOTPs] = await db.query(
      `SELECT id FROM password_reset_otps
       WHERE email = ?
       AND created_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
       LIMIT 1`,
      [email]
    );

    if (recentOTPs.length > 0) {
      return res.status(429).json({
        success: false,
        message: "Please wait 10 minutes before requesting another OTP"
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = await bcrypt.hash(otp, 10);

    await db.query(
      `UPDATE password_reset_otps
       SET used_at = NOW()
       WHERE email = ? AND used_at IS NULL`,
      [email]
    );

    await db.query(
      `INSERT INTO password_reset_otps
       (email, otp_hash, expires_at)
       VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))`,
      [email, otpHash]
    );

    try {
      await transporter.sendMail({
        from: `"Sri Vakulamatha Silks" <${process.env.EMAIL_USER}>`,
        to: email,
        subject: "Password Reset OTP",
        text: `Your password reset OTP is ${otp}. It is valid for 10 minutes. Do not share it with anyone.`,
        html: `
          <div style="font-family:Arial;padding:20px;color:#4a1825">
            <h2>Sri Vakulamatha Silks</h2>
            <p>You requested to reset your password.</p>
            <h1 style="letter-spacing:6px;color:#9b2335">${otp}</h1>
            <p>This OTP expires in 10 minutes.</p>
            <p>If you did not request this, please ignore this email.</p>
          </div>
        `
      });
    } catch (emailError) {
      await db.query(
        `UPDATE password_reset_otps
         SET used_at = NOW()
         WHERE email = ? AND used_at IS NULL`,
        [email]
      );

      throw emailError;
    }

    return res.status(200).json({
      success: true,
      message: genericMessage
    });

  } catch (error) {
    console.error("Send reset OTP error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to send OTP. Please try again."
    });
  }
};


// ================= VERIFY RESET OTP =================

export const verifyResetOTP = async (req, res) => {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();

    if (!email || !/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid 6-digit OTP"
      });
    }

    const [records] = await db.query(
      `SELECT * FROM password_reset_otps
       WHERE email = ? AND used_at IS NULL
       ORDER BY id DESC LIMIT 1`,
      [email]
    );

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired OTP"
      });
    }

    const record = records[0];

    if (
      record.verified_at ||
      record.attempts >= MAX_OTP_ATTEMPTS ||
      new Date(record.expires_at).getTime() <= Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "OTP expired or already used. Please request a new OTP."
      });
    }

    const isValid = await bcrypt.compare(otp, record.otp_hash);

    if (!isValid) {
      await db.query(
        `UPDATE password_reset_otps
         SET attempts = attempts + 1
         WHERE id = ?`,
        [record.id]
      );

      return res.status(400).json({
        success: false,
        message: "Incorrect OTP"
      });
    }

    await db.query(
      `UPDATE password_reset_otps
       SET verified_at = NOW()
       WHERE id = ? AND used_at IS NULL`,
      [record.id]
    );

    const resetToken = jwt.sign(
      {
        email,
        otpId: record.id,
        purpose: "password-reset"
      },
      process.env.JWT_SECRET,
      { expiresIn: "10m" }
    );

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
      resetToken
    });

  } catch (error) {
    console.error("Verify OTP error:", error);

    return res.status(500).json({
      success: false,
      message: "OTP verification failed"
    });
  }
};


// ================= RESET PASSWORD =================

export const resetPassword = async (req, res) => {
  try {
    const { resetToken, newPassword } = req.body;

    if (!resetToken || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Please provide reset token and new password"
      });
    }

    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters"
      });
    }

    const decoded = jwt.verify(
      resetToken,
      process.env.JWT_SECRET
    );

    if (decoded.purpose !== "password-reset") {
      return res.status(401).json({
        success: false,
        message: "Invalid reset token"
      });
    }

    const [records] = await db.query(
      `SELECT id FROM password_reset_otps
       WHERE id = ?
       AND email = ?
       AND verified_at IS NOT NULL
       AND verified_at >= DATE_SUB(NOW(), INTERVAL 10 MINUTE)
       AND used_at IS NULL`,
      [decoded.otpId, decoded.email]
    );

    if (records.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Reset session expired. Please verify OTP again."
      });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 12);

    const connection = await db.getConnection();

    try {
      await connection.beginTransaction();

      const [updateResult] = await connection.query(
        "UPDATE users SET password = ? WHERE email = ?",
        [hashedPassword, decoded.email]
      );

      if (updateResult.affectedRows === 0) {
        await connection.rollback();

        return res.status(404).json({
          success: false,
          message: "User not found"
        });
      }

      await connection.query(
        `UPDATE password_reset_otps
         SET used_at = NOW()
         WHERE id = ? AND used_at IS NULL`,
        [decoded.otpId]
      );

      await connection.commit();

      return res.status(200).json({
        success: true,
        message: "Password reset successful. Please login with your new password."
      });

    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }

  } catch (error) {
    console.error("Reset password error:", error.message);

    if (error.name === "JsonWebTokenError" ||
        error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Invalid or expired reset session"
      });
    }

    return res.status(500).json({
      success: false,
      message: "Password reset failed"
    });
  }
};

