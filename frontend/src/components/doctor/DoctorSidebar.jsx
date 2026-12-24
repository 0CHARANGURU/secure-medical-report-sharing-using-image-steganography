import { NavLink } from "react-router-dom";

import {
  LayoutDashboard,
  Search,
  Users,
  Send,
  ContactRound,
  UserRound,
  LockKeyhole,
  LogOut,
  Stethoscope,
  FileCheck2
} from "lucide-react";
import {
  FaFileMedical,
  FaFileUpload,
  FaInbox,
  FaPaperPlane,
  FaBell as GeneralBell,
  FaHistory as ActivityHistoryIcon,
} from "react-icons/fa";

const menuItems = [
  {
    label: "Dashboard",
    path: "/doctor/dashboard",
    icon: LayoutDashboard,
  },
  {
    label: "Search Patient",
    path: "/doctor/search-patient",
    icon: Search,
  },
  {
    label: "My Patients",
    path: "/doctor/my-patients",
    icon: Users,
  },
  {
    label: "Sent Requests",
    path: "/doctor/sent-requests",
    icon: Send,
  },
  {
    label: "Doctor Directory",
    path: "/doctor/directory",
    icon: ContactRound,
  },
  {
    label: "My Profile",
    path: "/profile",
    icon: UserRound,
  },
  
  {
  label: "My Reports",
  path: "/doctor/reports",
  icon: FaFileMedical,
},
{
  label: "Upload Report",
  path: "/doctor/reports/upload",
  icon: FaFileUpload,
},
{
  label: "Received Reports",
  path: "/doctor/reports/received",
  icon: FaInbox,
},
{
    label: "Create Report Request",
    path: "/doctor/report-requests/create",
    icon: FaFileMedical
},

{
    label: "Sent Report Requests",
    path: "/doctor/report-requests/sent",
    icon: FaPaperPlane
},

{
    label: "Received Report Requests",
    path: "/doctor/report-requests/received",
    icon: FaInbox
},
{
  label: "Shared Reports",
  path: "/doctor/shared-reports",
  icon: FileCheck2,
},
{
    label: "Notifications",
    path: "/doctor/notifications",
    icon: GeneralBell
},

{
    label: "My Activity",
    path: "/doctor/activity",
    icon: ActivityHistoryIcon
},
];

const DoctorSidebar = ({ onLogout, onNavigate }) => {
  return (
    <aside className="care-sidebar">
      <div className="care-brand">
        <Stethoscope size={30} />

        <div>
          <h2>Doctor Portal</h2>
          <small>Medical Report Sharing</small>
        </div>
      </div>

      <nav aria-label="Doctor navigation">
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

export default DoctorSidebar;
