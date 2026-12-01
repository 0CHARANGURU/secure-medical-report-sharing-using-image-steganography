import { Navbar as BootstrapNavbar, Button } from "react-bootstrap";

import {
  FaShieldAlt,
  FaBars,
  FaUserCircle,
  FaSignOutAlt,
} from "react-icons/fa";

import { useDispatch, useSelector } from "react-redux";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import { logoutUser } from "../../redux/slices/authSlice.js";

function Navbar({ onToggleSidebar }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { user, loading } = useSelector((state) => state.auth);

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();

      toast.success("Logout successful");

      navigate("/login", {
        replace: true,
      });
    } catch (error) {
      toast.error(typeof error === "string" ? error : "Logout failed");
    }
  };

  return (
    <BootstrapNavbar className="admin-navbar px-3" variant="dark">
      <Button
        variant="outline-light"
        className="me-3"
        onClick={onToggleSidebar}
        aria-label="Toggle sidebar"
      >
        <FaBars />
      </Button>

      <BootstrapNavbar.Brand className="d-flex align-items-center gap-2">
        <FaShieldAlt />

        <span className="d-none d-sm-inline">Secure Medical Portal</span>
      </BootstrapNavbar.Brand>

      <div className="ms-auto d-flex align-items-center gap-3">
        <div className="text-white d-none d-md-flex align-items-center gap-2">
          <FaUserCircle size={25} />

          <div>
            <div className="small">{user?.name}</div>

            <div className="small opacity-75">{user?.userId}</div>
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
    </BootstrapNavbar>
  );
}

export default Navbar;
