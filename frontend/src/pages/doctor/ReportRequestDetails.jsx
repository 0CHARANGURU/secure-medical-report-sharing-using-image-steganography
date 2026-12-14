import { useEffect, useState } from "react";

import {

    Container,
    Card,
    Row,
    Col,
    Button,
    Alert,
    Spinner

} from "react-bootstrap";

import {

    useDispatch,
    useSelector

} from "react-redux";

import {

    useParams,
    useNavigate

} from "react-router-dom";

import {

    FaArrowLeft,
    FaSyncAlt

} from "react-icons/fa";

import {

    fetchReportRequestDetails,

    clearReportRequestDetails

} from "../../redux/slices/reportRequestSlice.js";

import {

    REPORT_REQUEST_PATHS

} from "../../constants/reportRequestConstants.js";

import {

    getEntityId,

    formatRequestDate,

    canCancelRequest,

    canRespondToRequest

} from "../../utils/reportRequestAdapter.js";

import RequestStatusBadge
    from "../../components/reportRequests/RequestStatusBadge.jsx";

import AcceptReportRequestModal
    from "../../components/reportRequests/AcceptReportRequestModal.jsx";

import RejectReportRequestModal
    from "../../components/reportRequests/RejectReportRequestModal.jsx";

import CancelReportRequestModal
    from "../../components/reportRequests/CancelReportRequestModal.jsx";

// ==========================================
// REUSABLE INFORMATION COMPONENT
// ==========================================

const DetailField = ({ label, children }) => {

    return (

        <div className="mb-3">

            <small className="text-muted d-block mb-1">

                {label}

            </small>

            <div className="fw-medium text-break">

                {children ?? "—"}

            </div>

        </div>

    );

};

const ParticipantCard = ({ title, user }) => {

    return (

        <Card className="border h-100">

            <Card.Body>

                <h6 className="text-muted">

                    {title}

                </h6>

                <h5 className="mb-1">

                    {user?.name || "Unknown"}

                </h5>

                <small className="text-muted">

                    {user?.userId || "—"}

                </small>

            </Card.Body>

        </Card>

    );

};

// ==========================================
// REQUEST DETAILS PAGE
// ==========================================

const ReportRequestDetails = () => {

    const { requestId } = useParams();

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const user = useSelector(

        (state) => state.auth.user

    );

    const currentDoctorId = getEntityId(user);

    const {

        data: request,

        loading,

        error

    } = useSelector(

        (state) => state.reportRequests.details

    );

    const actionLoading = useSelector(

        (state) => state.reportRequests.action.loading

    );

    const [modalType, setModalType] = useState("");

    const [refresh, setRefresh] = useState(0);

    // ======================================
    // LOAD REQUEST DETAILS
    // ======================================

    useEffect(() => {

        if (!requestId || !currentDoctorId) {
            return;
        }

        const operation = dispatch(

            fetchReportRequestDetails(requestId)

        );

        return () => {

            operation.abort();

            dispatch(clearReportRequestDetails());

        };

    }, [

        dispatch,

        requestId,

        currentDoctorId,

        refresh

    ]);

    const isRequester =

        getEntityId(
            request?.requesterDoctorId
        ) === currentDoctorId;

    const handleBack = () => {

        navigate(

            !request || isRequester

                ? REPORT_REQUEST_PATHS.SENT

                : REPORT_REQUEST_PATHS.RECEIVED

        );

    };

    const closeModal = () => {

        setModalType("");

    };

    const handleActionSuccess = () => {

        setRefresh(
            (previous) => previous + 1
        );

    };

    // ======================================
    // LOADING STATE
    // ======================================

    if (loading) {

        return (

            <Container className="py-5 text-center">

                <Spinner animation="border" />

                <p className="mt-3">

                    Loading report request details...

                </p>

            </Container>

        );

    }

    // ======================================
    // ERROR STATE
    // ======================================

    if (error) {

        return (

            <Container fluid className="py-4">

                <Alert variant="danger">

                    {error}

                </Alert>

                <Button

                    variant="outline-primary"

                    onClick={handleBack}

                >
                    Back to Requests
                </Button>

            </Container>

        );

    }

    if (

        !request ||

        String(request._id) !== requestId

    ) {

        return (

            <Container className="py-5 text-center">

                <Spinner animation="border" />

                <p className="mt-3">

                    Loading request...

                </p>

            </Container>

        );

    }

    return (

        <Container fluid className="py-4">

            {/* Header */}

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">

                <div>

                    <Button

                        variant="link"

                        className="p-0 mb-2 text-decoration-none"

                        onClick={handleBack}

                    >

                        <FaArrowLeft className="me-2" />

                        Back to Requests

                    </Button>

                    <h3 className="mb-1">

                        Report Request Details

                    </h3>

                    <p className="text-muted mb-0">

                        Review the complete request information.

                    </p>

                </div>

                <Button

                    variant="outline-primary"

                    disabled={actionLoading}

                    onClick={handleActionSuccess}

                >

                    <FaSyncAlt className="me-2" />

                    Refresh

                </Button>

            </div>

            {/* Current Status */}

            <Card className="border-0 shadow-sm mb-4">

                <Card.Body>

                    <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">

                        <div>

                            <small className="text-muted">

                                Request Status

                            </small>

                            <div className="mt-2">

                                <RequestStatusBadge

                                    status={request.status}

                                />

                            </div>

                        </div>

                        <div>

                            <small className="text-muted">

                                Request ID

                            </small>

                            <div className="text-break">

                                {request._id}

                            </div>

                        </div>

                    </div>

                </Card.Body>

            </Card>

            {/* Participants */}

            <Row className="g-3 mb-4">

                <Col md={4}>

                    <ParticipantCard

                        title="Requesting Doctor"

                        user={request.requesterDoctorId}

                    />

                </Col>

                <Col md={4}>

                    <ParticipantCard

                        title="Receiving Doctor"

                        user={request.recipientDoctorId}

                    />

                </Col>

                <Col md={4}>

                    <ParticipantCard

                        title="Patient"

                        user={request.patientId}

                    />

                </Col>

            </Row>

            {/* Request Information */}

            <Row className="g-4">

                <Col lg={8}>

                    <Card className="border-0 shadow-sm mb-4">

                        <Card.Header className="bg-white">

                            <h5 className="mb-0">

                                Request Information

                            </h5>

                        </Card.Header>

                        <Card.Body>

                            <DetailField label="Request Purpose">

                                <div style={{ whiteSpace: "pre-wrap" }}>

                                    {request.purpose}

                                </div>

                            </DetailField>

                            <hr />

                            <DetailField label="Doctor Response">

                                <div style={{ whiteSpace: "pre-wrap" }}>

                                    {
                                        request.responseMessage ||
                                        "No response yet"
                                    }

                                </div>

                            </DetailField>

                            <hr />

                            <DetailField label="Selected Medical Report">

                                {request.reportId

                                    ? "Medical report selected"

                                    : "No report selected"}

                            </DetailField>

                            {request.reportId && (

                                <DetailField label="Report Reference">

                                    {getEntityId(request.reportId)}

                                </DetailField>

                            )}

                            {request.status ===
                                "AWAITING_CONSENT" && (

                                <Alert variant="info" className="mb-0">

                                    The receiving doctor has selected
                                    a report. Patient consent is required
                                    before shared access is granted.

                                </Alert>

                            )}

                            {request.status === "PENDING" && (

                                <Alert variant="warning" className="mb-0">

                                    Waiting for the receiving doctor
                                    to respond to this request.

                                </Alert>

                            )}

                            {request.status === "REJECTED" && (

                                <Alert variant="danger" className="mb-0">

                                    The receiving doctor has rejected
                                    this request.

                                </Alert>

                            )}

                            {request.status === "CANCELLED" && (

                                <Alert variant="secondary" className="mb-0">

                                    This request has been cancelled.

                                </Alert>

                            )}

                        </Card.Body>

                    </Card>

                </Col>

                <Col lg={4}>

                    <Card className="border-0 shadow-sm mb-4">

                        <Card.Header className="bg-white">

                            <h5 className="mb-0">

                                Request Timeline

                            </h5>

                        </Card.Header>

                        <Card.Body>

                            <DetailField label="Requested At">

                                {formatRequestDate(
                                    request.createdAt
                                )}

                            </DetailField>

                            <DetailField label="Responded At">

                                {formatRequestDate(
                                    request.respondedAt
                                )}

                            </DetailField>

                            <DetailField label="Cancelled At">

                                {formatRequestDate(
                                    request.cancelledAt
                                )}

                            </DetailField>

                            <DetailField label="Last Updated">

                                {formatRequestDate(
                                    request.updatedAt
                                )}

                            </DetailField>

                            <DetailField label="Request Activity">

                                {request.isActive

                                    ? "Active"

                                    : "Closed"}

                            </DetailField>

                        </Card.Body>

                    </Card>

                    {/* Available Actions */}

                    <Card className="border-0 shadow-sm">

                        <Card.Header className="bg-white">

                            <h5 className="mb-0">

                                Available Actions

                            </h5>

                        </Card.Header>

                        <Card.Body className="d-grid gap-2">

                            {canRespondToRequest(

                                request,

                                currentDoctorId

                            ) && (

                                <>

                                    <Button

                                        variant="success"

                                        disabled={actionLoading}

                                        onClick={() =>
                                            setModalType("accept")
                                        }

                                    >
                                        Accept Request
                                    </Button>

                                    <Button

                                        variant="outline-danger"

                                        disabled={actionLoading}

                                        onClick={() =>
                                            setModalType("reject")
                                        }

                                    >
                                        Reject Request
                                    </Button>

                                </>

                            )}

                            {canCancelRequest(

                                request,

                                currentDoctorId

                            ) && (

                                <Button

                                    variant="outline-danger"

                                    disabled={actionLoading}

                                    onClick={() =>
                                        setModalType("cancel")
                                    }

                                >
                                    Cancel Request
                                </Button>

                            )}

                            {!canRespondToRequest(

                                request,

                                currentDoctorId

                            ) &&

                            !canCancelRequest(

                                request,

                                currentDoctorId

                            ) && (

                                <p className="text-muted mb-0">

                                    No actions are currently
                                    available for this request.

                                </p>

                            )}

                        </Card.Body>

                    </Card>

                </Col>

            </Row>

            {/* Action Modals */}

            {modalType === "accept" && (

                <AcceptReportRequestModal

                    show={true}

                    request={request}

                    onHide={closeModal}

                    onSuccess={handleActionSuccess}

                />

            )}

            {modalType === "reject" && (

                <RejectReportRequestModal

                    show={true}

                    request={request}

                    onHide={closeModal}

                    onSuccess={handleActionSuccess}

                />

            )}

            {modalType === "cancel" && (

                <CancelReportRequestModal

                    show={true}

                    request={request}

                    onHide={closeModal}

                    onSuccess={handleActionSuccess}

                />

            )}

        </Container>

    );

};

export default ReportRequestDetails;