
import {
  useEffect,
  useRef,
} from "react";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import {
  ToastContainer,
} from "react-toastify";

import {
  checkAuth,
} from "./redux/slices/authSlice.js";

import {
  clearReportState,
} from "./redux/slices/reportSlice.js";

import AppRoutes from "./routes/AppRoutes.jsx";

import "react-toastify/dist/ReactToastify.css";

import "./styles/reports.css";

const App = () => {
  const dispatch = useDispatch();

  const {
    user,
    isAuthenticated,
    initialized,
  } = useSelector(
    (state) => state.auth
  );

  const authIdentity =
    initialized && isAuthenticated && user
      ? `${user._id || user.id}:${user.role}`
      : null;

  const previousIdentity =
    useRef(authIdentity);

  // Existing authentication initialization.

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  // Clear confidential report metadata when
  // the logged-in identity changes.

  useEffect(() => {
    if (
      previousIdentity.current !==
      authIdentity
    ) {
      dispatch(clearReportState());

      previousIdentity.current =
        authIdentity;
    }
  }, [dispatch, authIdentity]);

  return (
    <>
      <AppRoutes
        key={authIdentity || "guest"}
      />

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
      />
    </>
  );
};

export default App;
