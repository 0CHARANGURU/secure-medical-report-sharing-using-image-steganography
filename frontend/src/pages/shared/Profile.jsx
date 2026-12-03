import { useEffect } from "react";

import { useDispatch, useSelector } from "react-redux";

import { Link } from "react-router-dom";

import { fetchMyProfile } from "../../redux/slices/userSlice";

import "../../styles/profile.css";

const ProfileField = ({ label, value }) => (
  <div className="profile-field">
    <span>{label}</span>

    <strong>{value || "Not Available"}</strong>
  </div>
);

export default function Profile() {
  const dispatch = useDispatch();

  const {
    myProfile,

    profileLoading,

    profileError,
  } = useSelector((state) => state.users);

  useEffect(() => {
    const request = dispatch(fetchMyProfile());

    return () => request.abort();
  }, [dispatch]);

  if (profileLoading) {
    return (
      <div className="account-page">
        <p>Loading profile...</p>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="account-page">
        <div className="account-error">{profileError}</div>

        <button
          className="account-btn account-btn-primary"
          onClick={() => dispatch(fetchMyProfile())}
        >
          Retry
        </button>
      </div>
    );
  }

  if (!myProfile) {
    return null;
  }

  const profile = myProfile.profile || {};

  const role = myProfile.role?.toLowerCase();

  return (
    <div className="account-page">
      <div className="account-page-heading">
        <div>
          <h2>My Profile</h2>

          <p>View and manage your account information.</p>
        </div>

        <Link to="/profile/edit" className="account-btn account-btn-primary">
          Edit Profile
        </Link>
      </div>

      <div className="profile-card profile-banner">
        <div className="profile-avatar">
          {myProfile.name?.charAt(0).toUpperCase() || "U"}
        </div>

        <div>
          <h2>{myProfile.name}</h2>

          <p>{myProfile.userId}</p>

          <span className="profile-role">{myProfile.role}</span>
        </div>
      </div>

      <div className="profile-card">
        <h3>Account Information</h3>

        <div className="profile-grid">
          <ProfileField label="Full Name" value={myProfile.name} />

          <ProfileField label="User ID" value={myProfile.userId} />

          <ProfileField label="Email Address" value={myProfile.email} />

          <ProfileField label="Role" value={myProfile.role} />

          <ProfileField
            label="Account Status"
            value={myProfile.isActive ? "Active" : "Inactive"}
          />
        </div>
      </div>

      {role === "doctor" && (
        <div className="profile-card">
          <h3>Professional Information</h3>

          <div className="profile-grid">
            <ProfileField
              label="Specialization"
              value={profile.specialization}
            />

            <ProfileField label="Hospital" value={profile.hospitalName} />

            <ProfileField label="Qualification" value={profile.qualification} />

            <ProfileField
              label="Registration Number"
              value={profile.registrationNumber}
            />

            <ProfileField label="Phone Number" value={profile.phone} />

            <ProfileField label="Address" value={profile.address} />
          </div>
        </div>
      )}

      {role === "patient" && (
        <div className="profile-card">
          <h3>Personal Information</h3>

          <div className="profile-grid">
            <ProfileField
              label="Date of Birth"
              value={
                profile.dateOfBirth
                  ? new Date(profile.dateOfBirth).toLocaleDateString("en-IN")
                  : null
              }
            />

            <ProfileField label="Gender" value={profile.gender} />

            <ProfileField label="Blood Group" value={profile.bloodGroup} />

            <ProfileField label="Phone Number" value={profile.phone} />

            <ProfileField label="Address" value={profile.address} />
          </div>
        </div>
      )}

      <div className="profile-card">
        <h3>Account Security</h3>

        <div className="account-security-row">
          <div>
            <strong>Change Password</strong>

            <p>Update your current account password.</p>
          </div>

          <Link
            to="/profile/change-password"
            className="account-btn account-btn-outline"
          >
            Change Password
          </Link>
        </div>

        <div className="account-security-row">
          <div>
            <strong>Change Email Address</strong>

            <p>Update your registered email address.</p>
          </div>

          <Link
            to="/profile/change-email"
            className="account-btn account-btn-outline"
          >
            Change Email
          </Link>
        </div>
      </div>
    </div>
  );
}
