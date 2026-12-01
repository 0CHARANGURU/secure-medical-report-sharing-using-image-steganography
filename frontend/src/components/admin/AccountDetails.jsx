import { useEffect } from "react";

import {
    Card,
    Row,
    Col,
    Button,
    Alert,
    Spinner,
    Badge
} from "react-bootstrap";

import {
    FaArrowLeft,
    FaUserCircle
} from "react-icons/fa";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    useParams,
    Link
} from "react-router-dom";

import {

    fetchDoctorDetails,

    fetchPatientDetails,

    clearSelectedAccount

} from "../../redux/slices/userSlice.js";

import StatusBadge
    from "../common/StatusBadge.jsx";

function AccountDetails({ role }) {

    const { id } = useParams();

    const dispatch = useDispatch();

    const isDoctor = role === "doctor";

    const roleName = isDoctor
        ? "Doctor"
        : "Patient";

    const {

        selectedAccount,

        loading,

        error

    } = useSelector(
        state => state.users
    );

    useEffect(() => {

        const request = dispatch(

            role === "doctor"

                ? fetchDoctorDetails(id)

                : fetchPatientDetails(id)

        );

        return () => {

            request.abort();

            dispatch(clearSelectedAccount());

        };

    }, [dispatch, id, role]);

    const formatDate = (value) => {

        if (!value) {
            return "Not Available";
        }

        return new Date(value).toLocaleDateString(
            "en-IN",
            { timeZone: "UTC" }
        );

    };

    const formatDateTime = (value) => {

        if (!value) {
            return "Never";
        }

        return new Date(value).toLocaleString("en-IN");

    };

    if (loading) {

        return (

            <div className="text-center py-5">

                <Spinner animation="border" />

                <p className="mt-3">
                    Loading account details...
                </p>

            </div>

        );

    }

    if (error) {

        return (

            <>

                <Button

                    as={Link}

                    to={`/admin/${role}s`}

                    variant="outline-secondary"

                    className="mb-3"

                >

                    <FaArrowLeft className="me-2" />

                    Back

                </Button>

                <Alert variant="danger">

                    {error}

                </Alert>

            </>

        );

    }

    if (
        !selectedAccount?.userId ||
        selectedAccount.userId._id !== id
    ) {

        return <Alert variant="info">
            Loading account details...
        </Alert>;

    }

    const profile = selectedAccount;

    const user = profile.userId;

    const commonDetails = [

        ["Full Name", user.name],

        [`${roleName} ID`, user.userId],

        ["Email Address", user.email],

        ["Phone Number", profile.phone],

        ["Address", profile.address],

        ["Account Created", formatDate(user.createdAt)],

        ["Last Login", formatDateTime(user.lastLogin)]

    ];

    const roleDetails = isDoctor

        ? [

            ["Specialization", profile.specialization],

            ["Hospital Name", profile.hospitalName],

            ["Registration Number", profile.registrationNumber],

            ["Qualification", profile.qualification]

        ]

        : [

            ["Date of Birth", formatDate(profile.dateOfBirth)],

            ["Gender", profile.gender],

            ["Blood Group", profile.bloodGroup]

        ];

    const renderDetails = (details) => (

        <Row className="g-4">

            {details.map(([label, value]) => (

                <Col md={6} key={label}>

                    <div className="detail-field">

                        <small className="text-muted">

                            {label}

                        </small>

                        <div className="fw-semibold mt-1">

                            {value || "Not Available"}

                        </div>

                    </div>

                </Col>

            ))}

        </Row>

    );

    return (

        <div>

            <Button

                as={Link}

                to={`/admin/${role}s`}

                variant="outline-secondary"

                className="mb-4"

            >

                <FaArrowLeft className="me-2" />

                Back to {roleName}s

            </Button>

            <Card className="admin-card mb-4">

                <Card.Body className="p-4">

                    <div className="d-flex flex-wrap gap-4 align-items-center">

                        <FaUserCircle

                            size={80}

                            className="profile-avatar"

                        />

                        <div>

                            <h3 className="mb-1">

                                {user.name}

                            </h3>

                            <p className="text-muted mb-2">

                                {user.userId}

                            </p>

                            <StatusBadge

                                isActive={user.isActive}

                            />

                            <Badge

                                bg={
                                    user.mustChangePassword
                                        ? "warning"
                                        : "success"
                                }

                                text={
                                    user.mustChangePassword
                                        ? "dark"
                                        : undefined
                                }

                                className="ms-2"

                            >

                                {user.mustChangePassword

                                    ? "Pending First Login"

                                    : "Account Setup Completed"

                                }

                            </Badge>

                        </div>

                    </div>

                </Card.Body>

            </Card>

            <Card className="admin-card mb-4">

                <Card.Body className="p-4">

                    <h5 className="form-section-heading">

                        Personal Information

                    </h5>

                    {renderDetails(commonDetails)}

                </Card.Body>

            </Card>

            <Card className="admin-card">

                <Card.Body className="p-4">

                    <h5 className="form-section-heading">

                        {isDoctor

                            ? "Professional Information"

                            : "Patient Information"

                        }

                    </h5>

                    {renderDetails(roleDetails)}

                </Card.Body>

            </Card>

        </div>

    );

}

export default AccountDetails;  