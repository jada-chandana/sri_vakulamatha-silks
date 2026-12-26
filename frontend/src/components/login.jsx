
import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  ArrowLeft,
  UserRound,
  CheckCircle
} from "lucide-react";
import "./login.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

function Login({ onLoginSuccess, onSignupClick, onBack }) {
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Forgot password states
  const [forgotMode, setForgotMode] = useState(false);
  const [step, setStep] = useState(1);
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // ================= LOGIN =================

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed");
      }

      sessionStorage.setItem("token", data.token);
      sessionStorage.setItem("user", JSON.stringify(data.user));

      onLoginSuccess?.(data.user);

    } catch (err) {
      setError(err.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  // ================= SEND OTP =================

  const handleSendOTP = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: formData.email,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send OTP");
      }

      setStep(2);
      setSuccess(data.message);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ================= VERIFY OTP =================

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/verify-reset-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: formData.email,
            otp,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed");
      }

      setResetToken(data.resetToken);
      setStep(3);
      setSuccess("OTP verified successfully!");

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ================= RESET PASSWORD =================

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (newPassword.length < 8) {
      setError("Password must contain at least 8 characters");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(
        `${API_URL}/api/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            resetToken,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed");
      }

      setSuccess(data.message);

      setTimeout(() => {
        setForgotMode(false);
        setStep(1);
        setOtp("");
        setResetToken("");
        setNewPassword("");
        setConfirmPassword("");
        setFormData((prev) => ({
          ...prev,
          password: "",
        }));
        setSuccess("");
      }, 1800);

    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // ================= BACK TO LOGIN =================

  const handleBackToLogin = () => {
    setForgotMode(false);
    setStep(1);
    setOtp("");
    setResetToken("");
    setNewPassword("");
    setConfirmPassword("");
    setError("");
    setSuccess("");
  };

  return (
    <div className="auth-page">
      <div className="auth-container">

        <button
          className="auth-back"
          onClick={onBack}
          type="button"
        >
          <ArrowLeft size={17} />
          Back to Store
        </button>

        <div className="auth-card">

          <div className="auth-brand">
            <div className="auth-logo">
              <UserRound size={25} />
            </div>

            <span>SRI VAKULAMATHA SILKS</span>
            <small>Your tradition, our passion.</small>
          </div>

          {/* ================= LOGIN ================= */}

          {!forgotMode && (
            <>
              <div className="auth-heading">
                <span className="auth-eyebrow">
                  WELCOME BACK
                </span>

                <h1>Sign <em>In</em></h1>

                <p>
                  Login to explore your shopping experience.
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                <div className="auth-field">
                  <label>Email Address</label>

                  <input
                    type="email"
                    name="email"
                    placeholder="Enter your email"
                    value={formData.email}
                    onChange={handleChange}
                    required
                  />
                </div>

                <div className="auth-field">
                  <label>Password</label>

                  <div className="auth-password">
                    <input
                      type={showPassword ? "text" : "password"}
                      name="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={handleChange}
                      required
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword(!showPassword)
                      }
                      aria-label={
                        showPassword
                          ? "Hide password"
                          : "Show password"
                      }
                    >
                      {showPassword
                        ? <EyeOff size={18} />
                        : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <div className="auth-forgot">
                  <button
                    type="button"
                    onClick={() => {
                      setForgotMode(true);
                      setError("");
                      setSuccess("");
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>

                {error && (
                  <p className="auth-error">{error}</p>
                )}

                <button
                  className="auth-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading
                    ? "PLEASE WAIT..."
                    : "LOGIN TO YOUR ACCOUNT"}
                </button>
              </form>

              <div className="auth-switch">
                Don't have an account?

                <button
                  type="button"
                  onClick={onSignupClick}
                >
                  Create Account
                </button>
              </div>
            </>
          )}

          {/* ================= FORGOT PASSWORD ================= */}

          {forgotMode && (
            <>
              <div className="auth-heading">
                <span className="auth-eyebrow">
                  ACCOUNT RECOVERY
                </span>

                <h1>
                  {step === 1 && <>Forgot <em>Password?</em></>}
                  {step === 2 && <>Verify <em>OTP</em></>}
                  {step === 3 && <>New <em>Password</em></>}
                </h1>

                <p>
                  {step === 1 &&
                    "Enter your registered email to receive a password reset OTP."}

                  {step === 2 &&
                    `Enter the 6-digit OTP sent to ${formData.email}.`}

                  {step === 3 &&
                    "Create a new secure password for your account."}
                </p>
              </div>

              {/* STEP 1: EMAIL */}

              {step === 1 && (
                <form onSubmit={handleSendOTP}>
                  <div className="auth-field">
                    <label>Email Address</label>

                    <input
                      type="email"
                      placeholder="Enter your registered email"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          email: e.target.value,
                        })
                      }
                      required
                    />
                  </div>

                  {error && (
                    <p className="auth-error">{error}</p>
                  )}

                  {success && (
                    <p className="auth-success">{success}</p>
                  )}

                  <button
                    className="auth-submit"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? "SENDING OTP..."
                      : "SEND OTP"}
                  </button>
                </form>
              )}

              {/* STEP 2: OTP */}

              {step === 2 && (
                <form onSubmit={handleVerifyOTP}>
                  <div className="auth-field">
                    <label>6-Digit OTP</label>

                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="Enter OTP"
                      value={otp}
                      onChange={(e) =>
                        setOtp(
                          e.target.value
                            .replace(/\D/g, "")
                            .slice(0, 6)
                        )
                      }
                      required
                    />
                  </div>

                  {error && (
                    <p className="auth-error">{error}</p>
                  )}

                  {success && (
                    <p className="auth-success">{success}</p>
                  )}

                  <button
                    className="auth-submit"
                    type="submit"
                    disabled={loading || otp.length !== 6}
                  >
                    {loading
                      ? "VERIFYING..."
                      : "VERIFY OTP"}
                  </button>
                </form>
              )}

              {/* STEP 3: NEW PASSWORD */}

              {step === 3 && (
                <form onSubmit={handleResetPassword}>
                  <div className="auth-field">
                    <label>New Password</label>

                    <div className="auth-password">
                      <input
                        type={
                          showNewPassword ? "text" : "password"
                        }
                        placeholder="Enter new password"
                        value={newPassword}
                        onChange={(e) =>
                          setNewPassword(e.target.value)
                        }
                        minLength={8}
                        required
                      />

                      <button
                        type="button"
                        onClick={() =>
                          setShowNewPassword(!showNewPassword)
                        }
                        aria-label="Toggle new password visibility"
                      >
                        {showNewPassword
                          ? <EyeOff size={18} />
                          : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div className="auth-field">
                    <label>Confirm New Password</label>

                    <input
                      type="password"
                      placeholder="Confirm new password"
                      value={confirmPassword}
                      onChange={(e) =>
                        setConfirmPassword(e.target.value)
                      }
                      minLength={8}
                      required
                    />
                  </div>

                  {error && (
                    <p className="auth-error">{error}</p>
                  )}

                  {success && (
                    <p className="auth-success">
                      <CheckCircle
                        size={16}
                        style={{
                          display: "inline",
                          verticalAlign: "middle",
                          marginRight: 5
                        }}
                      />
                      {success}
                    </p>
                  )}

                  <button
                    className="auth-submit"
                    type="submit"
                    disabled={loading}
                  >
                    {loading
                      ? "RESETTING PASSWORD..."
                      : "RESET PASSWORD"}
                  </button>
                </form>
              )}

              <div className="auth-switch">
                Remember your password?

                <button
                  type="button"
                  onClick={handleBackToLogin}
                >
                  Back to Login
                </button>
              </div>
            </>
          )}

          <div className="auth-footer">
            SRI VAKULAMATHA SILKS
          </div>

        </div>
      </div>
    </div>
  );
}

export default Login;
