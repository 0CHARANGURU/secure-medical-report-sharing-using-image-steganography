import { useEffect } from "react";

import { useDispatch } from "react-redux";

import { ToastContainer } from "react-toastify";

import { checkAuth } from "./redux/slices/authSlice.js";

import AppRoutes from "./routes/AppRoutes.jsx";



import "./styles/App.css";

function App() {
  const dispatch = useDispatch();

  useEffect(() => {
    dispatch(checkAuth());
  }, [dispatch]);

  return (
    <>
      <AppRoutes />

      <ToastContainer
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        pauseOnHover
        draggable
        theme="light"
      />
    </>
  );
}

export default App;
