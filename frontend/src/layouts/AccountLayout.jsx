import {
  Outlet,
  Link,
  useNavigate,
} from "react-router-dom";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  Navbar,
  Button,
} from "react-bootstrap";

import {
  FaShieldAlt,
  FaArrowLeft,
  FaUserCircle,
  FaSignOutAlt,
} from "react-icons/fa";

import { toast } from "react-toastify";

import AdminLayout from "./AdminLayout.jsx";

import {
  logoutUser,
} from "../redux/slices/authSlice.js";

import getDashboardRoute
  from "../utils/getDashboardRoute.js";

import "../styles/profile.css";

function AccountLayout() {
  const dispatch = useDispatch();

  const navigate = useNavigate();

  const { user, loading } = useSelector(
    (state) => state.auth,
  );

  const role = user?.role?.toLowerCase();

  const handleLogout = async () => {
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

  // Administrator profile pages use
  // the existing AdminLayout

  if (role === "admin") {
    return <AdminLayout />;
  }

  // Doctor and patient account layout

  return (
    <div className="account-layout min-vh-100">

      <Navbar
        className="admin-navbar px-3"
        variant="dark"
      >
        <Navbar.Brand
          className="d-flex align-items-center gap-2"
        >
          <FaShieldAlt />

          <span className="d-none d-sm-inline">
            Secure Medical Portal
          </span>
        </Navbar.Brand>

        <div className="ms-auto d-flex align-items-center gap-3">

          <div className="text-white d-none d-md-flex align-items-center gap-2">

            <FaUserCircle size={25} />

            <div>
              <div className="small">
                {user?.name}
              </div>

              <div className="small opacity-75">
                {user?.userId}
              </div>
            </div>

          </div>

          <Button
            variant="outline-light"
            size="sm"
            onClick={handleLogout}
            disabled={loading}
          >
            <FaSignOutAlt className="me-2" />

            Logout
          </Button>

        </div>
      </Navbar>

      <div className="container pt-4">

        <Link
          to={getDashboardRoute(role)}
          className="btn btn-outline-secondary"
        >
          <FaArrowLeft className="me-2" />

          Back to Dashboard
        </Link>

      </div>

      <Outlet />

    </div>
  );
}

export default AccountLayout;