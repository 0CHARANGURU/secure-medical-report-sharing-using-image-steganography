import { NavLink } from "react-router-dom";
import { FaFileMedical } from "react-icons/fa";
import {
  LayoutDashboard,
  UserRoundPlus,
  Users,
  UserRound,
  LockKeyhole,
  LogOut,
  HeartPulse,
} from "lucide-react";

const menuItems = [
  {
    label: "Dashboard",
    path: "/patient/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Relationship Requests",
    path: "/patient/relationship-requests",
    icon: UserRoundPlus,
  },
  {
    label: "My Doctors",
    path: "/patient/my-doctors",
    icon: Users,
  },
  {
    label: "My Profile",
    path: "/profile",
    icon: UserRound,
  },
  {
    label: "Change Password",
    path: "/profile/change-password",
    icon: LockKeyhole,
  },
  {
  label: "My Medical Reports",
  path: "/patient/reports",
  icon: FaFileMedical,
},
];

const PatientSidebar = ({ onLogout, onNavigate }) => {
  return (
    <aside className="care-sidebar">
      <div className="care-brand">
        <HeartPulse size={30} />

        <div>
          <h2>Patient Portal</h2>
          <small>Medical Report Sharing</small>
        </div>
      </div>

      <nav aria-label="Patient navigation">
        {menuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              end
              onClick={onNavigate}
              className={({ isActive }) =>
                `care-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={20} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <button type="button" className="care-logout" onClick={onLogout}>
        <LogOut size={20} />
        Logout
      </button>
    </aside>
  );
};

export default PatientSidebar;
