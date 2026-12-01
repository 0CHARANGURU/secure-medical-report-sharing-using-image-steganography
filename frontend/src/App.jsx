import { useEffect } from "react";
import {useDispatch,useSelector} from "react-redux";
import {ToastContainer} from "react-toastify";
import {checkAuth} from "./redux/slices/authSlice.js";
import AppRoutes from "./routes/AppRoutes.jsx";
import Loader from "./components/common/Loader.jsx";
import "./styles/App.css";

function App() {

    const dispatch = useDispatch();

    const { initialized } = useSelector(
        (state) => state.auth
    );

    useEffect(() => {

        dispatch(checkAuth());

    }, [dispatch]);

    return (

        <>

            {initialized ? (
                <AppRoutes />
            ) : (
                <Loader />
            )}

            <ToastContainer

                position="top-right"

                autoClose={3000}

                hideProgressBar={false}

                newestOnTop={true}

                closeOnClick

                pauseOnHover={false}

                pauseOnFocusLoss={false}

                draggable

                theme="colored"

            />

        </>

    );

}

export default App;