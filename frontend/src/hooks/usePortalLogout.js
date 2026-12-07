import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

import {
    
    logoutUser
} from "../redux/slices/authSlice.js";

import {
    clearMyProfile
} from "../redux/slices/userSlice.js";

import {
    clearRelationshipState
} from "../redux/slices/relationshipSlice.js";

import {
    clearDirectoryState
} from "../redux/slices/directorySlice.js";

const usePortalLogout = () => {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const handleLogout = async () => {
        try {
            await dispatch(logoutUser()).unwrap();

            dispatch(clearMyProfile());

            dispatch(clearRelationshipState());

            dispatch(clearDirectoryState());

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