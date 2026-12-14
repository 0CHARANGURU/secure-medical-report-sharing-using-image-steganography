import { useEffect, useState } from "react";

import {

    Container,
    Card,
    Row,
    Col,
    Table,
    Button,
    Form,
    Alert,
    Spinner

} from "react-bootstrap";

import {

    useDispatch,
    useSelector

} from "react-redux";

import {

    Link,
    useNavigate

} from "react-router-dom";

import {

    FaEye,
    FaCheck,
    FaTimes,
    FaSyncAlt,
    FaPlus

} from "react-icons/fa";

import {

    fetchSentReportRequests,

    fetchReceivedReportRequests

} from "../../redux/slices/reportRequestSlice.js";

import {

    REPORT_REQUEST_STATUS_VALUES,

    REPORT_REQUEST_STATUS_LABELS,

    REPORT_REQUEST_PATHS

} from "../../constants/reportRequestConstants.js";

import {

    getEntityId,

    formatRequestDate,

    canCancelRequest,

    canRespondToRequest

} from "../../utils/reportRequestAdapter.js";

import RequestStatusBadge
    from "./RequestStatusBadge.jsx";

import AcceptReportRequestModal
    from "./AcceptReportRequestModal.jsx";

import RejectReportRequestModal
    from "./RejectReportRequestModal.jsx";

import CancelReportRequestModal
    from "./CancelReportRequestModal.jsx";

const ReportRequestList = ({ type = "sent" }) => {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const isSent = type === "sent";

    const currentUser = useSelector(

        (state) => state.auth.user

    );

    const currentDoctorId = getEntityId(
        currentUser
    );

    const {

        data: requests,

        loading,

        error,

        pagination

    } = useSelector(

        (state) =>
            state.reportRequests[
                isSent ? "sent" : "received"
            ]

    );

    const actionLoading = useSelector(

        (state) => state.reportRequests.action.loading

    );

    const [status, setStatus] = useState("");

    const [page, setPage] = useState(1);

    const [limit, setLimit] = useState(10);

    const [refresh, setRefresh] = useState(0);

    const [modalType, setModalType] = useState("");

    const [selectedRequest, setSelectedRequest] =
        useState(null);

    // ======================================
    // FETCH REQUEST LIST
    // ======================================

    useEffect(() => {

        if (!currentDoctorId) {
            return;
        }

        const params = {

            page,

            limit,

            ...(status ? { status } : {})

        };

        const operation = dispatch(

            isSent

                ? fetchSentReportRequests(params)

                : fetchReceivedReportRequests(params)

        );

        return () => {

            operation.abort();

        };

    }, [

        dispatch,

        isSent,

        currentDoctorId,

        status,

        page,

        limit,

        refresh

    ]);

    // Return to an available page if the
    // current filtered page becomes empty.

    useEffect(() => {

        if (

            !loading &&

            !error &&

            page > 1 &&

            requests.length === 0 &&

            page > Math.max(
                1,
                pagination.totalPages
            )

        ) {

            setPage(
                Math.max(
                    1,
                    pagination.totalPages
                )
            );

        }

    }, [

        loading,

        error,

        page,

        requests.length,

        pagination.totalPages

    ]);

    // ======================================
    // FILTER HANDLERS
    // ======================================

    const handleStatusChange = (event) => {

        setStatus(event.target.value);

        setPage(1);

    };

    const handleLimitChange = (event) => {

        setLimit(Number(event.target.value));

        setPage(1);

    };

    const reloadRequests = () => {

        setRefresh((previous) => previous + 1);

    };

    // ======================================
    // MODAL HANDLERS
    // ======================================

    const openModal = (action, request) => {

        setSelectedRequest(request);

        setModalType(action);

    };

    const closeModal = () => {

        setModalType("");

        setSelectedRequest(null);

    };

    const handleActionSuccess = () => {

        reloadRequests();

    };

    return (

        <Container fluid className="py-4">

            {/* Page Header */}

            <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">

                <div>

                    <h3 className="mb-1">

                        {isSent
                            ? "Sent Report Requests"
                            : "Received Report Requests"}

                    </h3>

                    <p className="text-muted mb-0">

                        {isSent

                            ? "Track medical report requests you have sent."

                            : "Review medical report requests from other doctors."}

                    </p>

                </div>

                {isSent && (

                    <Button

                        variant="primary"

                        onClick={() =>
                            navigate(
                                REPORT_REQUEST_PATHS.CREATE
                            )
                        }

                    >

                        <FaPlus className="me-2" />

                        Create Request

                    </Button>

                )}

            </div>

            {/* Filter Section */}

            <Card className="border-0 shadow-sm mb-4">

                <Card.Body>

                    <Row className="align-items-end g-3">

                        <Col md={5}>

                            <Form.Label>
                                Filter by Status
                            </Form.Label>

                            <Form.Select

                                value={status}

                                onChange={handleStatusChange}

                            >

                                <option value="">
                                    All Statuses
                                </option>

                                {REPORT_REQUEST_STATUS_VALUES.map(
                                    (value) => (

                                    <option

                                        key={value}

                                        value={value}

                                    >

                                        {
                                            REPORT_REQUEST_STATUS_LABELS[value]
                                        }

                                    </option>

                                ))}

                            </Form.Select>

                        </Col>

                        <Col md={3}>

                            <Form.Label>
                                Records per page
                            </Form.Label>

                            <Form.Select

                                value={limit}

                                onChange={handleLimitChange}

                            >

                                <option value={5}>5</option>

                                <option value={10}>10</option>

                                <option value={20}>20</option>

                                <option value={50}>50</option>

                            </Form.Select>

                        </Col>

                        <Col md={4}>

                            <Button

                                variant="outline-primary"

                                disabled={loading}

                                onClick={reloadRequests}

                            >

                                <FaSyncAlt className="me-2" />

                                Refresh

                            </Button>

                        </Col>

                    </Row>

                </Card.Body>

            </Card>

            {/* Error State */}

            {error && (

                <Alert variant="danger">

                    {error}

                    <Button

                        variant="outline-danger"

                        size="sm"

                        className="ms-3"

                        onClick={reloadRequests}

                    >
                        Retry
                    </Button>

                </Alert>

            )}

            {/* Loading State */}

            {loading && (

                <Card className="border-0 shadow-sm">

                    <Card.Body className="text-center py-5">

                        <Spinner animation="border" />

                        <p className="mt-3 mb-0">

                            Loading report requests...

                        </p>

                    </Card.Body>

                </Card>

            )}

            {/* Empty State */}

            {!loading && !error &&
                requests.length === 0 && (

                <Card className="border-0 shadow-sm">

                    <Card.Body className="text-center py-5">

                        <h5>No Report Requests Found</h5>

                        <p className="text-muted mb-0">

                            {status

                                ? "No requests match the selected status."

                                : isSent

                                    ? "You have not sent any medical report requests."

                                    : "You have not received any medical report requests."}

                        </p>

                    </Card.Body>

                </Card>

            )}

            {/* Request Table */}

            {!loading && !error &&
                requests.length > 0 && (

                <Card className="border-0 shadow-sm">

                    <Card.Body className="p-0">

                        <Table

                            responsive

                            hover

                            className="align-middle mb-0"

                        >

                            <thead className="table-light">

                                <tr>

                                    <th>#</th>

                                    <th>Patient</th>

                                    <th>

                                        {isSent

                                            ? "Recipient Doctor"

                                            : "Requesting Doctor"}

                                    </th>

                                    <th>Purpose</th>

                                    <th>Status</th>

                                    <th>Requested At</th>

                                    <th>Actions</th>

                                </tr>

                            </thead>

                            <tbody>

                                {requests.map(
                                    (request, index) => {

                                    const otherDoctor = isSent

                                        ? request.recipientDoctorId

                                        : request.requesterDoctorId;

                                    return (

                                        <tr key={request._id}>

                                            <td>

                                                {
                                                    (page - 1) *
                                                    limit +
                                                    index + 1
                                                }

                                            </td>

                                            <td>

                                                <div className="fw-semibold">

                                                    {
                                                        request.patientId?.name ||
                                                        "Patient"
                                                    }

                                                </div>

                                                <small className="text-muted">

                                                    {
                                                        request.patientId?.userId
                                                    }

                                                </small>

                                            </td>

                                            <td>

                                                <div className="fw-semibold">

                                                    {
                                                        otherDoctor?.name ||
                                                        "Doctor"
                                                    }

                                                </div>

                                                <small className="text-muted">

                                                    {otherDoctor?.userId}

                                                </small>

                                            </td>

                                            <td>

                                                <div style={{ maxWidth: 230 }}>

                                                    {
                                                        request.purpose?.length > 75

                                                            ? `${request.purpose.slice(0, 75)}...`

                                                            : request.purpose
                                                    }

                                                </div>

                                            </td>

                                            <td>

                                                <RequestStatusBadge

                                                    status={request.status}

                                                />

                                            </td>

                                            <td>

                                                {formatRequestDate(
                                                    request.createdAt
                                                )}

                                            </td>

                                            <td>

                                                <div className="d-flex flex-wrap gap-2">

                                                    <Button

                                                        as={Link}

                                                        size="sm"

                                                        variant="outline-primary"

                                                        to={`${REPORT_REQUEST_PATHS.DETAILS}/${request._id}`}

                                                    >

                                                        <FaEye className="me-1" />

                                                        View

                                                    </Button>

                                                    {isSent &&
                                                        canCancelRequest(
                                                            request,
                                                            currentDoctorId
                                                        ) && (

                                                        <Button

                                                            size="sm"

                                                            variant="outline-danger"

                                                            disabled={actionLoading}

                                                            onClick={() =>
                                                                openModal(
                                                                    "cancel",
                                                                    request
                                                                )
                                                            }

                                                        >

                                                            <FaTimes className="me-1" />

                                                            Cancel

                                                        </Button>

                                                    )}

                                                    {!isSent &&
                                                        canRespondToRequest(
                                                            request,
                                                            currentDoctorId
                                                        ) && (

                                                        <>

                                                            <Button

                                                                size="sm"

                                                                variant="success"

                                                                disabled={actionLoading}

                                                                onClick={() =>
                                                                    openModal(
                                                                        "accept",
                                                                        request
                                                                    )
                                                                }

                                                            >

                                                                <FaCheck className="me-1" />

                                                                Accept

                                                            </Button>

                                                            <Button

                                                                size="sm"

                                                                variant="outline-danger"

                                                                disabled={actionLoading}

                                                                onClick={() =>
                                                                    openModal(
                                                                        "reject",
                                                                        request
                                                                    )
                                                                }

                                                            >

                                                                <FaTimes className="me-1" />

                                                                Reject

                                                            </Button>

                                                        </>

                                                    )}

                                                </div>

                                            </td>

                                        </tr>

                                    );

                                })}

                            </tbody>

                        </Table>

                    </Card.Body>

                </Card>

            )}

            {/* Pagination */}

            {!loading && !error && (

                <div className="d-flex flex-wrap justify-content-between align-items-center gap-3 mt-4">

                    <small className="text-muted">

                        Total requests: {pagination.total}

                    </small>

                    <div className="d-flex align-items-center gap-2">

                        <Button

                            variant="outline-secondary"

                            size="sm"

                            disabled={page <= 1}

                            onClick={() =>
                                setPage(
                                    (previous) => previous - 1
                                )
                            }

                        >
                            Previous
                        </Button>

                        <span>

                            Page {page} of {

                                Math.max(
                                    1,
                                    pagination.totalPages
                                )

                            }

                        </span>

                        <Button

                            variant="outline-secondary"

                            size="sm"

                            disabled={

                                page >= pagination.totalPages

                            }

                            onClick={() =>
                                setPage(
                                    (previous) => previous + 1
                                )
                            }

                        >
                            Next
                        </Button>

                    </div>

                </div>

            )}

            {/* Action Modals */}

            {modalType === "accept" && (

                <AcceptReportRequestModal

                    show={true}

                    request={selectedRequest}

                    onHide={closeModal}

                    onSuccess={handleActionSuccess}

                />

            )}

            {modalType === "reject" && (

                <RejectReportRequestModal

                    show={true}

                    request={selectedRequest}

                    onHide={closeModal}

                    onSuccess={handleActionSuccess}

                />

            )}

            {modalType === "cancel" && (

                <CancelReportRequestModal

                    show={true}

                    request={selectedRequest}

                    onHide={closeModal}

                    onSuccess={handleActionSuccess}

                />

            )}

        </Container>

    );

};

export default ReportRequestList;