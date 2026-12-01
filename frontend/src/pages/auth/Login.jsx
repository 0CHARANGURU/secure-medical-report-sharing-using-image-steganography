import { useState } from "react";

import {
    Container,
    Card,
    Form,
    Button,
    InputGroup,
    Spinner
} from "react-bootstrap";

import {
    FaUser,
    FaLock,
    FaEye,
    FaEyeSlash,
    FaShieldAlt
} from "react-icons/fa";

import {
    useDispatch,
    useSelector
} from "react-redux";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import {
    loginUser
} from "../../redux/slices/authSlice.js";

import getDashboardRoute
    from "../../utils/getDashboardRoute.js";

import "../../styles/auth.css";

function Login() {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const { loading } = useSelector(
        (state) => state.auth
    );

    const [formData, setFormData] = useState({
        identifier: "",
        password: ""
    });

    const [showPassword, setShowPassword] =
        useState(false);

    const handleChange = (e) => {

        const { name, value } = e.target;

        setFormData((previous) => ({
            ...previous,
            [name]: value
        }));

    };

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (
            !formData.identifier.trim() ||
            !formData.password
        ) {

            toast.error("Please fill all fields");

            return;

        }

        try {

            const user = await dispatch(

                loginUser({
                    identifier: formData.identifier.trim(),
                    password: formData.password
                })

            ).unwrap();

            toast.success("Login successful");

            if (user.mustChangePassword) {

                navigate("/first-login", {
                    replace: true
                });

            } else {

                navigate(
                    getDashboardRoute(user.role),
                    { replace: true }
                );

            }

        } catch (error) {

            toast.error(
                typeof error === "string"
                    ? error
                    : "Login failed"
            );

        }

    };

    return (

        <div className="auth-page">

            <Container>

                <Card className="auth-card">

                    <Card.Body className="p-4 p-md-5">

                        <div className="text-center mb-4">

                            <FaShieldAlt
                                className="auth-logo"
                            />

                            <h3 className="auth-title">
                                Secure Medical Portal
                            </h3>

                            <p className="text-muted">
                                Medical Report Sharing System
                            </p>

                        </div>

                        <h4 className="mb-4">
                            Sign In
                        </h4>

                        <Form onSubmit={handleSubmit}>

                            <Form.Group className="mb-3">

                                <Form.Label>
                                    User ID or Email
                                </Form.Label>

                                <InputGroup>

                                    <InputGroup.Text>
                                        <FaUser />
                                    </InputGroup.Text>

                                    <Form.Control
                                        type="text"
                                        name="identifier"
                                        placeholder="Enter User ID or Email"
                                        value={formData.identifier}
                                        onChange={handleChange}
                                        autoComplete="username"
                                        maxLength={254}
                                        disabled={loading}
                                        required
                                    />

                                </InputGroup>

                            </Form.Group>

                            <Form.Group className="mb-4">

                                <Form.Label>
                                    Password
                                </Form.Label>

                                <InputGroup>

                                    <InputGroup.Text>
                                        <FaLock />
                                    </InputGroup.Text>

                                    <Form.Control

                                        type={
                                            showPassword
                                                ? "text"
                                                : "password"
                                        }

                                        name="password"
                                        placeholder="Enter password"
                                        value={formData.password}
                                        onChange={handleChange}
                                        autoComplete="current-password"
                                        disabled={loading}
                                        required

                                    />

                                    <Button

                                        type="button"

                                        variant="outline-secondary"

                                        aria-label={
                                            showPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }

                                        onClick={() =>
                                            setShowPassword(
                                                !showPassword
                                            )
                                        }

                                    >

                                        {showPassword
                                            ? <FaEyeSlash />
                                            : <FaEye />
                                        }

                                    </Button>

                                </InputGroup>

                            </Form.Group>

                            <Button

                                type="submit"

                                className="auth-button w-100"

                                disabled={loading}

                            >

                                {loading ? (

                                    <>

                                        <Spinner
                                            animation="border"
                                            size="sm"
                                            className="me-2"
                                        />

                                        Signing In...

                                    </>

                                ) : (

                                    "Sign In"

                                )}

                            </Button>

                        </Form>

                        <div
                            className="
                                text-center
                                text-muted
                                small
                                mt-4
                            "
                        >

                            Accounts are provided by the
                            system administrator.

                        </div>

                    </Card.Body>

                </Card>

            </Container>

        </div>

    );

}

export default Login;