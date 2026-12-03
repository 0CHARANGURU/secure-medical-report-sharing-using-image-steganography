import { useEffect, useState } from "react";

import { useDispatch, useSelector } from "react-redux";

import { Link, useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import { fetchMyProfile, updateMyProfile } from "../../redux/slices/userSlice";

import { updateAuthUser } from "../../redux/slices/authSlice";

import { getErrorMessage } from "../../utils/accountHelpers";

import "../../styles/profile.css";

export default function EditProfile() {
  const dispatch = useDispatch();

  const navigate = useNavigate();

  const {
    myProfile,

    profileLoading,

    profileUpdating,

    profileError,
  } = useSelector((state) => state.users);

  const [form, setForm] = useState({
    name: "",

    phone: "",

    address: "",
  });

  useEffect(() => {
    const request = dispatch(fetchMyProfile());

    return () => request.abort();
  }, [dispatch]);

  useEffect(() => {
    if (myProfile) {
      setForm({
        name: myProfile.name || "",

        phone: myProfile.profile?.phone || "",

        address: myProfile.profile?.address || "",
      });
    }
  }, [myProfile]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((previous) => ({
      ...previous,

      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (profileUpdating || !myProfile) return;

    const data = {};

    if (form.name.trim() !== myProfile.name) {
      data.name = form.name.trim();
    }

    if (myProfile.role !== "admin") {
      if (form.phone.trim() !== (myProfile.profile?.phone || "")) {
        data.phone = form.phone.trim();
      }

      if (form.address.trim() !== (myProfile.profile?.address || "")) {
        data.address = form.address.trim();
      }
    }

    if (Object.keys(data).length === 0) {
      return toast.info("No changes to update.");
    }

    try {
      const result = await dispatch(updateMyProfile(data)).unwrap();

      dispatch(
        updateAuthUser({
          name: result.name,
        }),
      );

      toast.success("Profile updated successfully.");

      navigate("/profile");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  if (profileLoading) {
    return <div className="account-page">Loading profile...</div>;
  }

  if (!myProfile) {
    return (
      <div className="account-page">
        <div className="account-error">
          {profileError || "Profile unavailable."}
        </div>

        <Link to="/profile">Back to Profile</Link>
      </div>
    );
  }

  const isAdmin = myProfile.role === "admin";

  return (
    <div className="account-page">
      <div className="profile-card account-form-card">
        <h2>Edit Profile</h2>

        <p className="account-description">Update your personal information.</p>

        <form onSubmit={handleSubmit}>
          <div className="account-form-group">
            <label>User ID</label>

            <input value={myProfile.userId || ""} disabled />
          </div>

          <div className="account-form-group">
            <label>Full Name</label>

            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              minLength={2}
              maxLength={100}
              required
            />
          </div>

          <div className="account-form-group">
            <label>Email Address</label>

            <input value={myProfile.email || ""} disabled />

            <small>Use Change Email to update this field.</small>
          </div>

          {!isAdmin && (
            <>
              <div className="account-form-group">
                <label>Phone Number</label>

                <input
                  type="tel"
                  name="phone"
                  value={form.phone}
                  onChange={handleChange}
                  maxLength={16}
                  pattern="[+]?[0-9]{10,15}"
                />
              </div>

              <div className="account-form-group">
                <label>Address</label>

                <textarea
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  rows={4}
                  maxLength={500}
                />
              </div>
            </>
          )}

          <div className="account-form-actions">
            <Link to="/profile" className="account-btn account-btn-outline">
              Cancel
            </Link>

            <button
              type="submit"
              disabled={profileUpdating}
              className="account-btn account-btn-primary"
            >
              {profileUpdating ? "Updating..." : "Save Changes"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
