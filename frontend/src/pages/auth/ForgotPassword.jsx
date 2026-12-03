import { useState } from "react";

import { Link } from "react-router-dom";

import { toast } from "react-toastify";

import { forgotPassword } from "../../services/authService";

import { getErrorMessage } from "../../utils/accountHelpers";

import "../../styles/profile.css";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");

  const [loading, setLoading] = useState(false);

  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (loading) return;

    try {
      setLoading(true);

      await forgotPassword({
        email: email.trim(),
      });

      setSubmitted(true);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="account-auth-wrapper">
      <div className="account-auth-card">
        <h2>Forgot Password</h2>

        {!submitted ? (
          <>
            <p className="account-description">
              Enter your registered email address to reset your password.
            </p>

            <form onSubmit={handleSubmit}>
              <div className="account-form-group">
                <label>Email Address</label>

                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter registered email"
                  autoComplete="email"
                  required
                />
              </div>

              <button
                type="submit"
                className="account-btn account-btn-primary"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send Reset Link"}
              </button>
            </form>
          </>
        ) : (
          <div className="account-message">
            If the email address is registered, a password reset link will be
            sent. Please check your inbox and spam folder.
          </div>
        )}

        <Link to="/login" className="account-back-link">
          Back to Login
        </Link>
      </div>
    </div>
  );
}
