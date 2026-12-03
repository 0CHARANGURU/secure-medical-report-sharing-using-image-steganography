import { useState } from "react";

import { useSelector } from "react-redux";

import { Link } from "react-router-dom";

import { toast } from "react-toastify";

import { changeEmail } from "../../services/userService";

import { getErrorMessage } from "../../utils/accountHelpers";

import "../../styles/profile.css";

export default function ChangeEmail() {
  const { user } = useSelector((state) => state.auth);

  const [newEmail, setNewEmail] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    if (newEmail.trim().toLowerCase() === user?.email?.toLowerCase()) {
      return toast.error("Enter a different email address.");
    }

    try {
      setLoading(true);

      const response = await changeEmail({
        newEmail: newEmail.trim().toLowerCase(),

        currentPassword,
      });

      toast.success(response.message);

      setCurrentPassword("");

      setSubmitted(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="account-page">
      <div className="profile-card account-form-card">
        <h2>Change Email Address</h2>

        {!submitted ? (
          <form onSubmit={handleSubmit}>
            <p className="account-description">
              Verify your new email address before updating your account.
            </p>

            <div className="account-form-group">
              <label>Current Email Address</label>

              <input type="email" value={user?.email || ""} disabled />
            </div>

            <div className="account-form-group">
              <label>New Email Address</label>

              <input
                type="email"
                value={newEmail}
                onChange={(e) => setNewEmail(e.target.value)}
                required
              />
            </div>

            <div className="account-form-group">
              <label>Current Password</label>

              <input
                type={showPassword ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                autoComplete="current-password"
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

            <div className="account-form-actions">
              <Link to="/profile" className="account-btn account-btn-outline">
                Cancel
              </Link>

              <button
                type="submit"
                disabled={loading}
                className="account-btn account-btn-primary"
              >
                {loading ? "Sending..." : "Send Verification Link"}
              </button>
            </div>
          </form>
        ) : (
          <>
            <div className="account-message">
              <strong>Verification email sent.</strong>

              <p>A verification link has been sent to {newEmail}.</p>

              <p>
                Your current email will remain unchanged until verification is
                completed.
              </p>

              <p>Open the verification link in this authenticated browser.</p>
            </div>

            <div className="account-form-actions">
              <button
                className="account-btn account-btn-outline"
                onClick={() => setSubmitted(false)}
              >
                Send Another Link
              </button>

              <Link to="/profile" className="account-btn account-btn-primary">
                Back to Profile
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
