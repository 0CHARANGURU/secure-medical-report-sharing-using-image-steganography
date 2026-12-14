import { useEffect, useState } from "react";

import {

    Modal,
    Button,
    Form,
    Alert,
    Spinner

} from "react-bootstrap";

import {

    useDispatch,
    useSelector

} from "react-redux";

import { toast } from "react-toastify";

import {

    fetchEligibleReports,

    acceptReportRequest,

    clearEligibleReports

} from "../../redux/slices/reportRequestSlice.js";

import {

    formatRequestDate,

    getRequestError

} from "../../utils/reportRequestAdapter.js";

const AcceptReportRequestModal = ({

    show,

    request,

    onHide,

    onSuccess

}) => {

    const dispatch = useDispatch();

    const {

        data: reports,

        loading,

        error

    } = useSelector(

        (state) => state.reportRequests.eligibleReports

    );

    const submitting = useSelector(

        (state) => state.reportRequests.action.loading

    );

    const [reportId, setReportId] = useState("");

    const [responseMessage, setResponseMessage] =
        useState("");

    const requestId = request?._id;

    useEffect(() => {

        if (!show || !requestId) {
            return;
        }

        setReportId("");

        setResponseMessage("");

        const operation = dispatch(

            fetchEligibleReports(requestId)

        );

        return () => {

            operation.abort();

            dispatch(clearEligibleReports());

        };

    }, [show, requestId, dispatch]);

    const handleAccept = async (event) => {

        event.preventDefault();

        if (submitting) {
            return;
        }

        if (

            !reportId ||

            !reports.some(
                (report) => report._id === reportId
            )

        ) {

            toast.error(
                "Please select an eligible medical report"
            );

            return;

        }

        try {

            const result = await dispatch(

                acceptReportRequest({

                    requestId,

                    data: {

                        reportId,

                        responseMessage:
                            responseMessage.trim()

                    }

                })

            ).unwrap();

            toast.success(

                result.message ||
                "Request accepted successfully"

            );

            onHide();

            onSuccess?.(result.data);

        } catch (error) {

            toast.error(
                getRequestError(error)
            );

        }

    };

    const handleClose = () => {

        if (!submitting) {
            onHide();
        }

    };

    return (

        <Modal

            show={show}

            onHide={handleClose}

            centered

            size="lg"

            backdrop={submitting ? "static" : true}

            keyboard={!submitting}

        >

            <Form onSubmit={handleAccept}>

                <Modal.Header closeButton={!submitting}>

                    <Modal.Title>
                        Accept Report Request
                    </Modal.Title>

                </Modal.Header>

                <Modal.Body>

                    <Alert variant="info">

                        Select a medical report belonging to
                        this patient. The requesting doctor
                        cannot access the report until the
                        patient grants consent.

                    </Alert>

                    {loading && (

                        <div className="text-center py-4">

                            <Spinner animation="border" />

                            <p className="mt-2">
                                Loading eligible reports...
                            </p>

                        </div>

                    )}

                    {error && (

                        <Alert variant="danger">

                            {error}

                            <div className="mt-2">

                                <Button

                                    size="sm"

                                    variant="outline-danger"

                                    onClick={() => dispatch(
                                        fetchEligibleReports(
                                            requestId
                                        )
                                    )}

                                >
                                    Retry
                                </Button>

                            </div>

                        </Alert>

                    )}

                    {!loading && !error &&
                        reports.length === 0 && (

                        <Alert variant="warning">

                            No eligible medical reports found.
                            Upload an active medical report
                            for this patient first.

                        </Alert>

                    )}

                    {!loading && !error &&
                        reports.length > 0 && (

                        <Form.Group className="mb-3">

                            <Form.Label>
                                Select Medical Report *
                            </Form.Label>

                            <Form.Select

                                value={reportId}

                                onChange={(event) =>
                                    setReportId(
                                        event.target.value
                                    )
                                }

                                required

                                disabled={submitting}

                            >

                                <option value="">
                                    Choose medical report
                                </option>

                                {reports.map((report) => (

                                    <option

                                        key={report._id}

                                        value={report._id}

                                    >

                                        {report.title ||
                                            "Medical Report"}

                                        {" — "}

                                        {report.reportType ||
                                            "Report"}

                                        {" — "}

                                        {formatRequestDate(
                                            report.createdAt
                                        )}

                                    </option>

                                ))}

                            </Form.Select>

                        </Form.Group>

                    )}

                    <Form.Group>

                        <Form.Label>
                            Response Message
                        </Form.Label>

                        <Form.Control

                            as="textarea"

                            rows={3}

                            maxLength={500}

                            value={responseMessage}

                            placeholder="Enter an optional response"

                            disabled={submitting}

                            onChange={(event) =>
                                setResponseMessage(
                                    event.target.value
                                )
                            }

                        />

                        <Form.Text>

                            {responseMessage.length}/500

                        </Form.Text>

                    </Form.Group>

                </Modal.Body>

                <Modal.Footer>

                    <Button

                        variant="secondary"

                        onClick={handleClose}

                        disabled={submitting}

                    >
                        Close
                    </Button>

                    <Button

                        type="submit"

                        variant="success"

                        disabled={

                            submitting ||

                            loading ||

                            Boolean(error) ||

                            !reportId

                        }

                    >

                        {submitting
                            ? "Accepting..."
                            : "Accept Request"}

                    </Button>

                </Modal.Footer>

            </Form>

        </Modal>

    );

};

export default AcceptReportRequestModal;