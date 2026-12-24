import {
  Navbar as BootstrapNavbar,
  Button,
  Dropdown,
} from "react-bootstrap";

import {
  Link,
  useNavigate,
} from "react-router-dom";

import {
  FaShieldAlt,
  FaBars,
  FaUserCircle,
  FaSignOutAlt,
  FaLock,
  FaEnvelope,
  FaUserEdit,
} from "react-icons/fa";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import { toast } from "react-toastify";

import {
  logoutUser,
} from "../../redux/slices/authSlice.js";

import NotificationBell from "../activity/NotificationBell.jsx";

function Navbar({ onToggleSidebar }) {
  const dispatch = useDispatch();

  const navigate = useNavigate();

  const { user, loading } = useSelector(
    (state) => state.auth,
  );

  // Logout

  const handleLogout = async () => {
    if (loading) {
      return;
    }

    try {
      await dispatch(logoutUser()).unwrap();

      toast.success("Logout successful");

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      toast.error(
        typeof error === "string"
          ? error
          : "Logout failed",
      );
    }
  };

  return (
    <BootstrapNavbar
      className="admin-navbar px-3"
      variant="dark"
    >

      {/* Sidebar Toggle */}

      <Button
        variant="outline-light"
        className="me-3"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
      >
        <FaBars />
      </Button>

      {/* Application Brand */}

      <BootstrapNavbar.Brand
        className="d-flex align-items-center gap-2"
      >
        <FaShieldAlt />

        <span className="d-none d-sm-inline">
          Secure Medical Portal
        </span>
      </BootstrapNavbar.Brand>

      {/* User Account */}

      <div className="ms-auto d-flex align-items-center gap-2">

        <NotificationBell variant="outline-light" />

      <Dropdown align="end">

          <Dropdown.Toggle
            variant="outline-light"
            id="account-dropdown"
            className="d-flex align-items-center gap-2"
          >

            <FaUserCircle size={25} />

            <div className="text-start d-none d-md-block">

              <div className="small">
                {user?.name || "User"}
              </div>

              <div className="small opacity-75">
                {user?.userId}
              </div>

            </div>

          </Dropdown.Toggle>

          <Dropdown.Menu>

            <Dropdown.Header>
              Account Settings
            </Dropdown.Header>

            <Dropdown.Item
              as={Link}
              to="/profile"
            >
              <FaUserCircle className="me-2" />

              My Profile
            </Dropdown.Item>

            <Dropdown.Item
              as={Link}
              to="/profile/edit"
            >
              <FaUserEdit className="me-2" />

              Edit Profile
            </Dropdown.Item>

            <Dropdown.Item
              as={Link}
              to="/profile/change-password"
            >
              <FaLock className="me-2" />

              Change Password
            </Dropdown.Item>

            <Dropdown.Item
              as={Link}
              to="/profile/change-email"
            >
              <FaEnvelope className="me-2" />

              Change Email
            </Dropdown.Item>

            <Dropdown.Divider />

            <Dropdown.Item
              className="text-danger"
              onClick={handleLogout}
              disabled={loading}
            >
              <FaSignOutAlt className="me-2" />

              {loading ? "Logging out..." : "Logout"}
            </Dropdown.Item>

          </Dropdown.Menu>

        </Dropdown>

      </div>

    </BootstrapNavbar>
  );
}

export default Navbar;