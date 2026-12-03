import { useState, useEffect } from "react";

import { Link, useNavigate, useSearchParams } from "react-router-dom";

import { useDispatch, useSelector } from "react-redux";

import { toast } from "react-toastify";

import { verifyEmail } from "../../services/userService";

import { getErrorMessage, endAccountSession } from "../../utils/accountHelpers";

import "../../styles/profile.css";

export default function VerifyEmail() {
  const dispatch = useDispatch();

  const navigate = useNavigate();

  const [searchParams, setSearchParams] = useSearchParams();

  const [token] = useState(() => searchParams.get("token") || "");

  const [loading, setLoading] = useState(false);

  const { isAuthenticated, initialized } = useSelector((state) => state.auth);

  useEffect(() => {
    if (searchParams.has("token")) {
      const params = new URLSearchParams(searchParams);

      params.delete("token");

      setSearchParams(params, {
        replace: true,
      });
    }
  }, [searchParams, setSearchParams]);

  const handleVerify = async () => {
    if (loading) return;

    try {
      setLoading(true);

      const response = await verifyEmail({
        token,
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
        <h2>Verify Email Address</h2>

        {!initialized ? (
          <p>Checking your session...</p>
        ) : !/^[a-f0-9]{64}$/.test(token) ? (
          <div className="account-error">
            Invalid or missing email verification link.
          </div>
        ) : !isAuthenticated ? (
          <>
            <div className="account-message">
              Please log in using your existing account credentials. After
              logging in, reopen the verification link from your email.
            </div>

            <Link to="/login" className="account-btn account-btn-primary">
              Go to Login
            </Link>
          </>
        ) : (
          <>
            <p className="account-description">
              Click below to confirm your new registered email address.
            </p>

            <div className="account-message">
              Your current login sessions will be invalidated after
              verification.
            </div>

            <button
              onClick={handleVerify}
              disabled={loading}
              className="account-btn account-btn-primary"
            >
              {loading ? "Verifying..." : "Verify Email Address"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
