import { useState, useEffect } from "react";

import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useDispatch } from "react-redux";

import { toast } from "react-toastify";

import { resetPassword } from "../../services/authService";

import {
  getErrorMessage,
  validatePassword,
  endAccountSession,
} from "../../utils/accountHelpers";

import "../../styles/profile.css";

export default function ResetPassword() {
  const navigate = useNavigate();

  const dispatch = useDispatch();

  const [searchParams, setSearchParams] = useSearchParams();

  const [token] = useState(() => searchParams.get("token") || "");

  const [newPassword, setNewPassword] = useState("");

  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (searchParams.has("token")) {
      const params = new URLSearchParams(searchParams);

      params.delete("token");

      setSearchParams(params, {
        replace: true,
      });
    }
  }, [searchParams, setSearchParams]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const validationError = validatePassword(newPassword);

    if (validationError) {
      return toast.error(validationError);
    }

    if (newPassword !== confirmPassword) {
      return toast.error("Passwords do not match.");
    }

    try {
      setLoading(true);

      const response = await resetPassword({
        token,

        newPassword,
      });

      toast.success(response.message);

      endAccountSession(dispatch, navigate);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="account-auth-wrapper">
      <div className="account-auth-card">
        <h2>Reset Password</h2>

        {!/^[a-f0-9]{64}$/.test(token) ? (
          <>
            <div className="account-error">
              Invalid or missing password reset link.
            </div>

            <Link to="/forgot-password" className="account-back-link">
              Request New Reset Link
            </Link>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="account-form-group">
              <label>New Password</label>

              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <div className="account-form-group">
              <label>Confirm Password</label>

              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                autoComplete="new-password"
                required
              />
            </div>

            <label className="account-checkbox">
              <input
                type="checkbox"
                checked={showPassword}
                onChange={(e) => setShowPassword(e.target.checked)}
              />
              Show Password
            </label>

            <p className="account-hint">
              Password must contain at least 12 characters.
            </p>

            <button
              type="submit"
              disabled={loading}
              className="account-btn account-btn-primary"
            >
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </form>
        )}

        <Link to="/login" className="account-back-link">
          Back to Login
        </Link>
      </div>
    </div>
  );
}
