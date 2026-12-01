import { useState } from "react";

import { Outlet } from "react-router-dom";

import Navbar from "../components/common/Navbar.jsx";

import Sidebar from "../components/common/Sidebar.jsx";

import "../styles/dashboard.css";

function AdminLayout() {

    const [sidebarOpen, setSidebarOpen] = useState(
        () => window.innerWidth >= 768
    );

    const toggleSidebar = () => {
        setSidebarOpen(previous => !previous);
    };

    const closeMobileSidebar = () => {

        if (window.innerWidth < 768) {
            setSidebarOpen(false);
        }

    };

    return (

        <div className="admin-layout">

            <Navbar
                onToggleSidebar={toggleSidebar}
            />

            <div className="admin-body">

                <Sidebar
                    isOpen={sidebarOpen}
                    onNavigate={closeMobileSidebar}
                />

                {sidebarOpen && (

                    <div
                        className="sidebar-backdrop"
                        onClick={() => setSidebarOpen(false)}
                    />

                )}

                <main className="admin-content">

                    <Outlet />

                </main>

            </div>

        </div>

    );

}

export default AdminLayout;