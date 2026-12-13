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

import DoctorSidebar from "../components/doctor/DoctorSidebar.jsx";

import {
    clearRelationshipState
} from "../redux/slices/relationshipSlice.js";

import {
    clearDirectoryState
} from "../redux/slices/directorySlice.js";

import "../styles/carePortal.css";
import {
  FaFileMedical,
  FaFileUpload,
  FaInbox,
} from "react-icons/fa";

const DoctorLayout = ({ onLogout }) => {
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
                <DoctorSidebar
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

                        <h3>Doctor Portal</h3>

                    </div>

                    <div className="care-account">

                        <UserRound size={20} />

                        <span>
                            {user?.name ||
                                user?.userId ||
                                "Doctor"}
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

export default DoctorLayout;