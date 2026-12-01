import {
    Container,
    Button
} from "react-bootstrap";

import { useNavigate } from "react-router-dom";

function NotFound() {

    const navigate = useNavigate();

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

            <h1 className="display-1 fw-bold">
                404
            </h1>

            <h3>Page Not Found</h3>

            <p className="text-muted">

                The requested page does not exist.

            </p>

            <Button

                onClick={() =>
                    navigate("/", { replace: true })
                }

            >

                Go to Home

            </Button>

        </Container>

    );

}

export default NotFound;