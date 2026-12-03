import { useState } from "react";

import { useDispatch } from "react-redux";

import { Link, useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import { changePassword } from "../../services/userService";

import {
  getErrorMessage,
  validatePassword,
  endAccountSession,
} from "../../utils/accountHelpers";

import "../../styles/profile.css";

export default function ChangePassword() {
  const dispatch = useDispatch();

  const navigate = useNavigate();

  const [form, setForm] = useState({
    currentPassword: "",

    newPassword: "",

    confirmPassword: "",
  });

  const [loading, setLoading] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const handleChange = (e) => {
    setForm((previous) => ({
      ...previous,

      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    const validationError = validatePassword(form.newPassword);

    if (validationError) {
      return toast.error(validationError);
    }

    if (form.newPassword !== form.confirmPassword) {
      return toast.error("Passwords do not match.");
    }

    if (form.currentPassword === form.newPassword) {
      return toast.error("New password must differ from current password.");
    }

    try {
      setLoading(true);

      const response = await changePassword({
        currentPassword: form.currentPassword,

        newPassword: form.newPassword,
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
    <div className="account-page">
      <div className="profile-card account-form-card">
        <h2>Change Password</h2>

        <p className="account-description">
          Update your password to keep your account secure.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="account-form-group">
            <label>Current Password</label>

            <input
              type={showPassword ? "text" : "password"}
              name="currentPassword"
              value={form.currentPassword}
              onChange={handleChange}
              autoComplete="current-password"
              required
            />
          </div>

          <div className="account-form-group">
            <label>New Password</label>

            <input
              type={showPassword ? "text" : "password"}
              name="newPassword"
              value={form.newPassword}
              onChange={handleChange}
              autoComplete="new-password"
              required
            />
          </div>

          <div className="account-form-group">
            <label>Confirm New Password</label>

            <input
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              value={form.confirmPassword}
              onChange={handleChange}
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

          <div className="account-message">
            You will be logged out of your account after changing your password.
          </div>

          <div className="account-form-actions">
            <Link to="/profile" className="account-btn account-btn-outline">
              Cancel
            </Link>

            <button
              type="submit"
              disabled={loading}
              className="account-btn account-btn-primary"
            >
              {loading ? "Changing..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
