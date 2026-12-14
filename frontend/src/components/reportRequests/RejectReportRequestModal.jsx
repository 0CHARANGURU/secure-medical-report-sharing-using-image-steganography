import { useEffect, useState } from "react";

import {

    Modal,
    Button,
    Form,
    Alert

} from "react-bootstrap";

import {

    useDispatch,
    useSelector

} from "react-redux";

import { toast } from "react-toastify";

import {

    rejectReportRequest

} from "../../redux/slices/reportRequestSlice.js";

import {

    getRequestError

} from "../../utils/reportRequestAdapter.js";

const RejectReportRequestModal = ({

    show,

    request,

    onHide,

    onSuccess

}) => {

    const dispatch = useDispatch();

    const submitting = useSelector(

        (state) => state.reportRequests.action.loading

    );

    const [reason, setReason] = useState("");

    useEffect(() => {

        if (show) {
            setReason("");
        }

    }, [show, request?._id]);

    const handleReject = async (event) => {

        event.preventDefault();

        if (submitting || !request?._id) {
            return;
        }

        if (reason.trim().length < 3) {

            toast.error(
                "Please enter a valid rejection reason"
            );

            return;

        }

        try {

            const result = await dispatch(

                rejectReportRequest({

                    requestId: request._id,

                    data: {

                        responseMessage: reason.trim()

                    }

                })

            ).unwrap();

            toast.success(result.message);

            onHide();

            onSuccess?.(result.data);

        } catch (error) {

            toast.error(
                getRequestError(error)
            );

        }

    };

    return (

        <Modal

            show={show}

            onHide={() => !submitting && onHide()}

            centered

            backdrop={submitting ? "static" : true}

            keyboard={!submitting}

        >

            <Form onSubmit={handleReject}>

                <Modal.Header closeButton={!submitting}>

                    <Modal.Title>
                        Reject Report Request
                    </Modal.Title>

                </Modal.Header>

                <Modal.Body>

                    <Alert variant="warning">

                        Rejecting this request will close
                        the current report request.

                    </Alert>

                    <Form.Group>

                        <Form.Label>
                            Rejection Reason *
                        </Form.Label>

                        <Form.Control

                            as="textarea"

                            rows={4}

                            value={reason}

                            minLength={3}

                            maxLength={500}

                            required

                            disabled={submitting}

                            placeholder="Enter rejection reason"

                            onChange={(event) =>
                                setReason(event.target.value)
                            }

                        />

                        <Form.Text>

                            {reason.length}/500

                        </Form.Text>

                    </Form.Group>

                </Modal.Body>

                <Modal.Footer>

                    <Button

                        variant="secondary"

                        disabled={submitting}

                        onClick={onHide}

                    >
                        Close
                    </Button>

                    <Button

                        type="submit"

                        variant="danger"

                        disabled={

                            submitting ||

                            reason.trim().length < 3

                        }

                    >

                        {submitting
                            ? "Rejecting..."
                            : "Reject Request"}

                    </Button>

                </Modal.Footer>

            </Form>

        </Modal>

    );

};

export default RejectReportRequestModal;