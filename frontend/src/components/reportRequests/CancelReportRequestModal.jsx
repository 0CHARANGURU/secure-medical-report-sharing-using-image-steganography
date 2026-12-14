import { Modal, Button, Alert }
    from "react-bootstrap";

import { useDispatch, useSelector }
    from "react-redux";

import { toast } from "react-toastify";

import {

    cancelReportRequest

} from "../../redux/slices/reportRequestSlice.js";

import {

    getRequestError

} from "../../utils/reportRequestAdapter.js";

const CancelReportRequestModal = ({

    show,

    request,

    onHide,

    onSuccess

}) => {

    const dispatch = useDispatch();

    const submitting = useSelector(

        (state) => state.reportRequests.action.loading

    );

    const handleCancel = async () => {

        if (submitting || !request?._id) {
            return;
        }

        try {

            const result = await dispatch(

                cancelReportRequest(
                    request._id
                )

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

            centered

            onHide={() => !submitting && onHide()}

            backdrop={submitting ? "static" : true}

            keyboard={!submitting}

        >

            <Modal.Header closeButton={!submitting}>

                <Modal.Title>
                    Cancel Report Request
                </Modal.Title>

            </Modal.Header>

            <Modal.Body>

                <Alert variant="warning">

                    Are you sure you want to cancel
                    this medical report request?

                </Alert>

                <p className="mb-0">

                    The request will be closed and retained
                    in your request history. You can create
                    another request later.

                </p>

            </Modal.Body>

            <Modal.Footer>

                <Button

                    variant="secondary"

                    disabled={submitting}

                    onClick={onHide}

                >
                    Keep Request
                </Button>

                <Button

                    variant="danger"

                    disabled={submitting}

                    onClick={handleCancel}

                >

                    {submitting
                        ? "Cancelling..."
                        : "Cancel Request"}

                </Button>

            </Modal.Footer>

        </Modal>

    );

};

export default CancelReportRequestModal;