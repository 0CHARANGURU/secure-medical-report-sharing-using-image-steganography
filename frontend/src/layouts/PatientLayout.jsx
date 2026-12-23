import {
    useEffect,
    useState
} from "react";

import { Outlet } from "react-router-dom";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    Menu,
    X,
    UserRound
} from "lucide-react";

import PatientSidebar from "../components/patient/PatientSidebar.jsx";

import {
    clearRelationshipState
} from "../redux/slices/relationshipSlice.js";

import {
    clearDirectoryState
} from "../redux/slices/directorySlice.js";

import "../styles/carePortal.css";

import {
  EmergencyNotificationBell,
} from "../components/emergency/EmergencyUI.jsx";

const PatientLayout = ({ onLogout }) => {
    const dispatch = useDispatch();

    const [sidebarOpen, setSidebarOpen] = useState(false);

    const user = useSelector(
        (state) => state.auth.user
    );

    const userId = user?._id || user?.id;

    useEffect(() => {
        return () => {
            dispatch(clearRelationshipState());
            dispatch(clearDirectoryState());
        };
    }, [dispatch, userId]);

    return (
        <div className="care-layout">

            {sidebarOpen && (
                <button
                    type="button"
                    className="care-overlay"
                    aria-label="Close navigation"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            <div
                className={`care-sidebar-wrapper ${
                    sidebarOpen ? "open" : ""
                }`}
            >
                <PatientSidebar
                    onLogout={onLogout}
                    onNavigate={() => {
                        setSidebarOpen(false);
                    }}
                />
            </div>

            <div className="care-main">

                <header className="care-topbar">

                    <div className="care-topbar-title">

                        <button
                            type="button"
                            className="care-menu-toggle"
                            aria-label="Toggle navigation"
                            aria-expanded={sidebarOpen}
                            onClick={() => {
                                setSidebarOpen(
                                    (previous) => !previous
                                );
                            }}
                        >
                            {sidebarOpen
                                ? <X size={23} />
                                : <Menu size={23} />
                            }
                        </button>

                        <h3>Patient Portal</h3>

                    </div>

                    <div className="care-account">
                        <EmergencyNotificationBell />

                        <UserRound size={20} />

                        <span>
                            {user?.name ||
                                user?.userId ||
                                "Patient"}
                        </span>

                    </div>

                </header>

                <main className="care-content">
                    <Outlet />
                </main>

            </div>

        </div>
    );
};

export default PatientLayout;