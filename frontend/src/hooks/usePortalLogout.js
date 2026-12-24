import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    
    logoutUser
} from "../redux/slices/authSlice.js";
import {
  clearEmergencyState,
} from "../redux/slices/emergencySlice.js";
import {
    clearMyProfile
} from "../redux/slices/userSlice.js";

import {
    clearRelationshipState
} from "../redux/slices/relationshipSlice.js";

import {
    clearDirectoryState
} from "../redux/slices/directorySlice.js";
import {
  clearReportState,
} from "../redux/slices/reportSlice.js";

import {

    clearReportRequestState

} from "../redux/slices/reportRequestSlice.js";

import {
  clearConsentState,
} from "../redux/slices/consentSlice.js";

import {
    clearAccessRevocationState
} from "../redux/slices/accessRevocationSlice.js";

const usePortalLogout = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            dispatch(clearReportState());

            await dispatch(logoutUser()).unwrap();

            dispatch(clearMyProfile());

            dispatch(clearRelationshipState());

            dispatch(clearDirectoryState());
            dispatch(clearReportState());
            dispatch(clearReportRequestState());
            dispatch(clearConsentState());
            dispatch(clearEmergencyState());
            dispatch(clearAccessRevocationState());
            toast.success("Logged out successfully");

            navigate("/login", {
                replace: true
            });

        } catch (error) {
            toast.error(
                typeof error === "string"
                    ? error
                    : "Logout failed. Please try again."
            );
        }
    };

    return handleLogout;
};

export default usePortalLogout;