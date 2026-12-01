import {
    Container,
    Button
} from "react-bootstrap";

import { FaShieldAlt } from "react-icons/fa";

import { useSelector } from "react-redux";

import { useNavigate } from "react-router-dom";

import getDashboardRoute
    from "../../utils/getDashboardRoute.js";

function Unauthorized() {

    const navigate = useNavigate();

    const { user } = useSelector(
        (state) => state.auth
    );

    const handleBack = () => {

        if (!user) {

            navigate("/login", { replace: true });

        } else if (user.mustChangePassword) {

            navigate("/first-login", { replace: true });

        } else {

            navigate(
                getDashboardRoute(user.role),
                { replace: true }
            );

        }

    };

    return (

        <Container
            className="
                min-vh-100
                d-flex
                flex-column
                justify-content-center
                align-items-center
                text-center
            "
        >

            <FaShieldAlt
                size={70}
                className="text-danger mb-3"
            />

            <h1 className="text-danger">
                403
            </h1>

            <h3>Unauthorized Access</h3>

            <p className="text-muted">

                You do not have permission to
                access this page.

            </p>

            <Button onClick={handleBack}>

                Go Back

            </Button>

        </Container>

    );

}

export default Unauthorized;