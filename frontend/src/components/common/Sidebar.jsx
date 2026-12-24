import { NavLink } from "react-router-dom";

import {
    FaTachometerAlt,
    FaUserMd,
    FaUsers,
    FaUserPlus,
    FaShieldAlt,
    FaUserCircle,
    FaBell,
    FaHistory
} from "react-icons/fa";

const menuItems = [

    {
        title: "Dashboard",
        path: "/admin/dashboard",
        icon: FaTachometerAlt
    },

    {
        title: "Manage Doctors",
        path: "/admin/doctors",
        icon: FaUserMd
    },

    {
        title: "Create Doctor",
        path: "/admin/doctors/create",
        icon: FaUserPlus
    },

    {
        title: "Manage Patients",
        path: "/admin/patients",
        icon: FaUsers
    },

    {
        title: "Create Patient",
        path: "/admin/patients/create",
        icon: FaUserPlus
    },

    {
        title: "My Profile",
        path: "/profile",
        icon: FaUserCircle
    },
    {
    title: "Notifications",
    path: "/admin/notifications",
    icon: FaBell
},

{
    title: "Audit Logs",
    path: "/admin/audit-logs",
    icon: FaHistory
},

];

function Sidebar({ isOpen, onNavigate }) {

    return (

        <aside
            className={`admin-sidebar ${
                isOpen ? "sidebar-open" : "sidebar-closed"
            }`}
        >

            <div className="sidebar-heading">

                <FaShieldAlt size={30} />

                <div>

                    <h6 className="mb-0">
                        Administrator
                    </h6>

                    <small className="text-muted">
                        Management Panel
                    </small>

                </div>

            </div>

            <div className="sidebar-menu">

                <p className="sidebar-label">
                    MAIN MENU
                </p>

                {menuItems.map(item => {

                    const Icon = item.icon;

                    return (

                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path !== "/profile"}
                            onClick={onNavigate}
                            className={({ isActive }) =>
                                `sidebar-link ${
                                    isActive ? "active" : ""
                                }`
                            }
                        >

                            <Icon size={18} />

                            <span>
                                {item.title}
                            </span>

                        </NavLink>

                    );

                })}

            </div>

            <div className="sidebar-footer">

                <small>
                    Secure Medical Report Sharing
                </small>

            </div>

        </aside>

    );

}

export default Sidebar;