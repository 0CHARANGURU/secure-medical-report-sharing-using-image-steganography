import {
    Container,
    Navbar,
    Card,
    Row,
    Col,
    Button
} from "react-bootstrap";

import {
    useSelector,
    useDispatch
} from "react-redux";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import {
    FaUsers,
    FaFileMedical,
    FaExchangeAlt,
    FaSignOutAlt
} from "react-icons/fa";

import {
    logoutUser
} from "../../redux/slices/authSlice.js";

function DoctorDashboard() {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { user, loading } = useSelector(
        (state) => state.auth
    );

    const handleLogout = async () => {

        try {

            await dispatch(logoutUser()).unwrap();

            toast.success("Logout successful");

            navigate("/login", { replace: true });

        } catch (error) {

            toast.error(
                typeof error === "string"
                    ? error
                    : "Logout failed"
            );

        }

    };

    return (

        <>

            <Navbar
                className="portal-navbar"
                variant="dark"
            >

                <Container>

                    <Navbar.Brand>
                        Doctor Portal
                    </Navbar.Brand>

                    <Button

                        variant="outline-light"

                        onClick={handleLogout}

                        disabled={loading}

                    >

                        <FaSignOutAlt className="me-2" />

                        Logout

                    </Button>

                </Container>

            </Navbar>

            <Container className="py-5">

                <h2>Doctor Dashboard</h2>

                <p className="text-muted">

                    Welcome, Dr. {user.name}

                </p>

                <Card className="mb-4 shadow-sm">

                    <Card.Body>

                        <h5>Account Information</h5>

                        <p>
                            <strong>Doctor ID:</strong>{" "}
                            {user.userId}
                        </p>

                        <p>
                            <strong>Email:</strong>{" "}
                            {user.email}
                        </p>

                        <p className="mb-0">
                            <strong>Role:</strong>{" "}
                            {user.role}
                        </p>

                    </Card.Body>

                </Card>

                <Row className="g-3">

                    <Col md={4}>

                        <Card className="dashboard-card">

                            <Card.Body>

                                <FaUsers size={30} />

                                <h5 className="mt-3">
                                    My Patients
                                </h5>

                                <p className="text-muted">
                                    Available in Phase 5
                                </p>

                            </Card.Body>

                        </Card>

                    </Col>

                    <Col md={4}>

                        <Card className="dashboard-card">

                            <Card.Body>

                                <FaFileMedical size={30} />

                                <h5 className="mt-3">
                                    Upload Reports
                                </h5>

                                <p className="text-muted">
                                    Available in Phase 7
                                </p>

                            </Card.Body>

                        </Card>

                    </Col>

                    <Col md={4}>

                        <Card className="dashboard-card">

                            <Card.Body>

                                <FaExchangeAlt size={30} />

                                <h5 className="mt-3">
                                    Request Reports
                                </h5>

                                <p className="text-muted">
                                    Available in Phase 8
                                </p>

                            </Card.Body>

                        </Card>

                    </Col>

                </Row>

            </Container>

        </>

    );

}

export default DoctorDashboard;