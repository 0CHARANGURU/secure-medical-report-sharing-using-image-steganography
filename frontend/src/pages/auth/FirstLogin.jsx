import { useState } from "react";

import {
    Container,
    Card,
    Form,
    Button,
    Spinner
} from "react-bootstrap";

import { FaLock } from "react-icons/fa";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    useNavigate,
    Navigate
} from "react-router-dom";

import { toast } from "react-toastify";

import {
    changeInitialPassword,
    logoutUser
} from "../../redux/slices/authSlice.js";

import getDashboardRoute
    from "../../utils/getDashboardRoute.js";

import "../../styles/auth.css";

function FirstLogin() {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { user, loading } = useSelector(
        (state) => state.auth
    );

    const [formData, setFormData] = useState({

        currentPassword: "",
        newPassword: "",
        confirmPassword: ""

    });

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        const {
            currentPassword,
            newPassword,
            confirmPassword
        } = formData;

        if (
            !currentPassword ||
            !newPassword ||
            !confirmPassword
        ) {

            toast.error("Please fill all fields");

            return;

        }

        if (newPassword.length < 12) {

            toast.error(
                "Password must contain at least 12 characters"
            );

            return;

        }

        if (
            new TextEncoder().encode(newPassword).length > 72
        ) {

            toast.error(
                "Password must not exceed 72 bytes"
            );

            return;

        }

        if (newPassword !== confirmPassword) {

            toast.error("Passwords do not match");

            return;

        }

        if (currentPassword === newPassword) {

            toast.error(
                "New password must be different"
            );

            return;

        }

        try {

            const updatedUser = await dispatch(

                changeInitialPassword({
                    currentPassword,
                    newPassword
                })

            ).unwrap();

            toast.success(
                "Password changed successfully"
            );

            navigate(
                getDashboardRoute(updatedUser.role),
                { replace: true }
            );

        } catch (error) {

            toast.error(
                typeof error === "string"
                    ? error
                    : "Password change failed"
            );

        }

    };

    const handleLogout = async () => {

        try {

            await dispatch(logoutUser()).unwrap();

            navigate("/login", { replace: true });

        } catch (error) {

            toast.error("Logout failed");

        }

    };

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (!user.mustChangePassword) {

        return (

            <Navigate

                to={getDashboardRoute(user.role)}

                replace

            />

        );

    }

    return (

        <div className="auth-page">

            <Container>

                <Card className="auth-card">

                    <Card.Body className="p-4 p-md-5">

                        <div className="text-center mb-4">

                            <FaLock className="auth-logo" />

                            <h3 className="auth-title">
                                Change Password
                            </h3>

                            <p className="text-muted">

                                Welcome, {user.name}.

                                You must change your
                                temporary password.

                            </p>

                        </div>

                        <Form onSubmit={handleSubmit}>

                            <Form.Group className="mb-3">

                                <Form.Label>
                                    Temporary Password
                                </Form.Label>

                                <Form.Control
                                    type="password"
                                    name="currentPassword"
                                    value={formData.currentPassword}
                                    onChange={handleChange}
                                    autoComplete="current-password"
                                    disabled={loading}
                                    required
                                />

                            </Form.Group>

                            <Form.Group className="mb-3">

                                <Form.Label>
                                    New Password
                                </Form.Label>

                                <Form.Control
                                    type="password"
                                    name="newPassword"
                                    value={formData.newPassword}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    disabled={loading}
                                    required
                                />

                                <Form.Text>

                                    Minimum 12 characters,
                                    maximum 72 bytes.

                                </Form.Text>

                            </Form.Group>

                            <Form.Group className="mb-4">

                                <Form.Label>
                                    Confirm Password
                                </Form.Label>

                                <Form.Control
                                    type="password"
                                    name="confirmPassword"
                                    value={formData.confirmPassword}
                                    onChange={handleChange}
                                    autoComplete="new-password"
                                    disabled={loading}
                                    required
                                />

                            </Form.Group>

                            <Button

                                type="submit"

                                className="auth-button w-100"

                                disabled={loading}

                            >

                                {loading ? (

                                    <>

                                        <Spinner
                                            size="sm"
                                            animation="border"
                                            className="me-2"
                                        />

                                        Processing...

                                    </>

                                ) : (

                                    "Change Password"

                                )}

                            </Button>

                            <Button

                                type="button"

                                variant="outline-secondary"

                                className="w-100 mt-3"

                                onClick={handleLogout}

                                disabled={loading}

                            >

                                Logout

                            </Button>

                        </Form>

                    </Card.Body>

                </Card>

            </Container>

        </div>

    );

}

export default FirstLogin;