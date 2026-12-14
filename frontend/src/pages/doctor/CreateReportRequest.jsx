import { useEffect, useState } from "react";

import {

    Container,
    Row,
    Col,
    Card,
    Form,
    Button,
    Alert,
    Spinner

} from "react-bootstrap";

import {

    useDispatch,
    useSelector

} from "react-redux";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

import api from "../../services/api.js";

import {

    getMyPatients

} from "../../services/relationshipService.js";

import {

    createReportRequest

} from "../../redux/slices/reportRequestSlice.js";

import {

    REPORT_REQUEST_PATHS,

    REPORT_REQUEST_LIMITS

} from "../../constants/reportRequestConstants.js";

import {

    normalizeApprovedPatients,

    normalizeDoctors,

    getEntityId,

    getRequestError,

    isObjectId

} from "../../utils/reportRequestAdapter.js";

const CreateReportRequest = () => {

    const dispatch = useDispatch();

    const navigate = useNavigate();

    const user = useSelector(
        (state) => state.auth.user
    );

    const currentDoctorId = getEntityId(user);

    const submitting = useSelector(

        (state) => state.reportRequests.create.loading

    );

    const [patients, setPatients] = useState([]);

    const [doctors, setDoctors] = useState([]);

    const [patientsLoading, setPatientsLoading] =
        useState(true);

    const [doctorsLoading, setDoctorsLoading] =
        useState(true);

    const [patientsError, setPatientsError] =
        useState("");

    const [doctorsError, setDoctorsError] =
        useState("");

    const [doctorPage, setDoctorPage] = useState(1);

    const [doctorSearch, setDoctorSearch] = useState("");

    const [doctorPages, setDoctorPages] = useState(1);

    const [selectedDoctor, setSelectedDoctor] =
        useState(null);

    const [retry, setRetry] = useState(0);

    const [form, setForm] = useState({

        patientId: "",

        recipientDoctorId: "",

        purpose: ""

    });

    // ======================================
    // LOAD APPROVED PATIENTS
    // ======================================

    useEffect(() => {

        let active = true;

        const loadPatients = async () => {

            setPatientsLoading(true);

            setPatientsError("");

            try {

                const response = await getMyPatients();

                if (!active) {
                    return;
                }

                setPatients(

                    normalizeApprovedPatients(
                        response
                    )

                );

            } catch (error) {

                if (active) {

                    setPatientsError(

                        getRequestError(
                            error,
                            "Unable to load approved patients"
                        )

                    );

                }

            } finally {

                if (active) {
                    setPatientsLoading(false);
                }

            }

        };

        loadPatients();

        return () => {
            active = false;
        };

    }, [currentDoctorId, retry]);

    // ======================================
    // LOAD DOCTOR DIRECTORY
    // ======================================

    useEffect(() => {

        const controller = new AbortController();

        let active = true;

        const loadDoctors = async () => {

            setDoctorsLoading(true);

            setDoctorsError("");

            try {

                const response = await api.get(

                    "/directory/doctors",

                    {

                        params: {

                            page: doctorPage,

                            limit: 10,

                            ...(doctorSearch.trim()
                                ? {
                                    search:
                                        doctorSearch.trim()
                                }
                                : {})

                        },

                        signal: controller.signal

                    }

                );

                if (!active) {
                    return;
                }

                setDoctors(

                    normalizeDoctors(

                        response.data,

                        currentDoctorId

                    )

                );

                setDoctorPages(

                    Math.max(
                        1,
                        response.data.pagination
                            ?.totalPages || 1
                    )

                );

            } catch (error) {

                if (
                    active &&
                    !controller.signal.aborted
                ) {

                    setDoctorsError(

                        getRequestError(
                            error,
                            "Unable to load doctors"
                        )

                    );

                }

            } finally {

                if (active) {
                    setDoctorsLoading(false);
                }

            }

        };

        const timeout = setTimeout(loadDoctors, 300);

        return () => {

            active = false;

            clearTimeout(timeout);

            controller.abort();

        };

    }, [

        doctorPage,

        doctorSearch,

        currentDoctorId,

        retry

    ]);

    // ======================================
    // HANDLE INPUT CHANGES
    // ======================================

    const handleChange = (event) => {

        const { name, value } = event.target;

        setForm((previous) => ({

            ...previous,

            [name]: value

        }));

    };

    const handleDoctorSelection = (event) => {

        const value = event.target.value;

        const doctor = doctors.find(

            (item) => item._id === value

        );

        setSelectedDoctor(

            doctor ||

            (
                selectedDoctor?._id === value
                    ? selectedDoctor
                    : null
            )

        );

        setForm((previous) => ({

            ...previous,

            recipientDoctorId: value

        }));

    };

    // ======================================
    // CREATE REPORT REQUEST
    // ======================================

    const handleSubmit = async (event) => {

        event.preventDefault();

        if (submitting) {
            return;
        }

        if (!isObjectId(form.patientId)) {

            toast.error(
                "Please select a valid patient"
            );

            return;

        }

        if (!isObjectId(form.recipientDoctorId)) {

            toast.error(
                "Please select a recipient doctor"
            );

            return;

        }

        if (
            form.recipientDoctorId ===
            currentDoctorId
        ) {

            toast.error(
                "You cannot send a request to yourself"
            );

            return;

        }

        const purpose = form.purpose.trim();

        if (

            purpose.length <
                REPORT_REQUEST_LIMITS.PURPOSE_MIN_LENGTH ||

            purpose.length >
                REPORT_REQUEST_LIMITS.PURPOSE_MAX_LENGTH

        ) {

            toast.error(
                "Purpose must contain 10 to 1000 characters"
            );

            return;

        }

        try {

            const result = await dispatch(

                createReportRequest({

                    patientId: form.patientId,

                    recipientDoctorId:
                        form.recipientDoctorId,

                    purpose

                })

            ).unwrap();

            toast.success(

                result.message ||
                "Report request sent successfully"

            );

            navigate(REPORT_REQUEST_PATHS.SENT);

        } catch (error) {

            toast.error(
                getRequestError(error)
            );

        }

    };

    const availableDoctors = [...doctors];

    if (

        selectedDoctor &&

        !availableDoctors.some(

            (item) =>
                item._id === selectedDoctor._id

        )

    ) {

        availableDoctors.unshift(selectedDoctor);

    }

    return (

        <Container fluid className="py-4">

            <div className="mb-4">

                <h3>Create Report Request</h3>

                <p className="text-muted">

                    Request an existing medical report
                    from another doctor.

                </p>

            </div>

            <Row>

                <Col lg={8}>

                    <Card className="shadow-sm border-0">

                        <Card.Body className="p-4">

                            <Form onSubmit={handleSubmit}>

                                {(patientsError ||
                                    doctorsError) && (

                                    <Alert variant="danger">

                                        {patientsError ||
                                            doctorsError}

                                        <div className="mt-2">

                                            <Button

                                                size="sm"

                                                variant="outline-danger"

                                                onClick={() =>
                                                    setRetry(
                                                        (n) => n + 1
                                                    )
                                                }

                                            >
                                                Retry
                                            </Button>

                                        </div>

                                    </Alert>

                                )}

                                <Form.Group className="mb-4">

                                    <Form.Label>
                                        Select Patient *
                                    </Form.Label>

                                    <Form.Select

                                        name="patientId"

                                        value={form.patientId}

                                        onChange={handleChange}

                                        disabled={

                                            patientsLoading ||

                                            submitting

                                        }

                                        required

                                    >

                                        <option value="">

                                            {patientsLoading
                                                ? "Loading patients..."
                                                : "Choose patient"}

                                        </option>

                                        {patients.map((patient) => (

                                            <option

                                                key={patient._id}

                                                value={patient._id}

                                            >

                                                {patient.name}

                                                {" — "}

                                                {patient.userId}

                                            </option>

                                        ))}

                                    </Form.Select>

                                    {!patientsLoading &&
                                        !patientsError &&
                                        patients.length === 0 && (

                                        <Form.Text className="text-danger">

                                            No approved patients found.

                                        </Form.Text>

                                    )}

                                </Form.Group>

                                <Form.Group className="mb-3">

                                    <Form.Label>
                                        Find Recipient Doctor
                                    </Form.Label>

                                    <Form.Control

                                        value={doctorSearch}

                                        placeholder="Search by doctor name or ID"

                                        disabled={submitting}

                                        onChange={(event) => {

                                            setDoctorSearch(
                                                event.target.value
                                            );

                                            setDoctorPage(1);

                                        }}

                                    />

                                </Form.Group>

                                <Form.Group className="mb-4">

                                    <Form.Label>
                                        Select Recipient Doctor *
                                    </Form.Label>

                                    <Form.Select

                                        value={
                                            form.recipientDoctorId
                                        }

                                        onChange={
                                            handleDoctorSelection
                                        }

                                        disabled={

                                            doctorsLoading ||

                                            submitting

                                        }

                                        required

                                    >

                                        <option value="">

                                            {doctorsLoading
                                                ? "Loading doctors..."
                                                : "Choose doctor"}

                                        </option>

                                        {availableDoctors.map(
                                            (doctor) => (

                                            <option

                                                key={doctor._id}

                                                value={doctor._id}

                                            >

                                                {doctor.name}

                                                {" — "}

                                                {doctor.userId}

                                            </option>

                                        ))}

                                    </Form.Select>

                                    <div className="d-flex align-items-center gap-2 mt-2">

                                        <Button

                                            size="sm"

                                            variant="outline-secondary"

                                            disabled={

                                                doctorPage <= 1 ||

                                                doctorsLoading ||

                                                submitting

                                            }

                                            onClick={() =>
                                                setDoctorPage(
                                                    (page) => page - 1
                                                )
                                            }

                                        >
                                            Previous
                                        </Button>

                                        <small>

                                            Page {doctorPage} of {doctorPages}

                                        </small>

                                        <Button

                                            size="sm"

                                            variant="outline-secondary"

                                            disabled={

                                                doctorPage >= doctorPages ||

                                                doctorsLoading ||

                                                submitting

                                            }

                                            onClick={() =>
                                                setDoctorPage(
                                                    (page) => page + 1
                                                )
                                            }

                                        >
                                            Next
                                        </Button>

                                    </div>

                                    <Form.Text>

                                        The selected doctor must also have
                                        an approved relationship with
                                        this patient.

                                    </Form.Text>

                                </Form.Group>

                                <Form.Group className="mb-4">

                                    <Form.Label>
                                        Request Purpose *
                                    </Form.Label>

                                    <Form.Control

                                        as="textarea"

                                        rows={5}

                                        name="purpose"

                                        value={form.purpose}

                                        onChange={handleChange}

                                        placeholder="Explain why the medical report is required"

                                        minLength={10}

                                        maxLength={1000}

                                        disabled={submitting}

                                        required

                                    />

                                    <Form.Text>

                                        {form.purpose.length}/1000

                                    </Form.Text>

                                </Form.Group>

                                <div className="d-flex gap-2">

                                    <Button

                                        type="submit"

                                        variant="primary"

                                        disabled={

                                            submitting ||

                                            patientsLoading ||

                                            doctorsLoading ||

                                            Boolean(patientsError) ||

                                            Boolean(doctorsError) ||

                                            !form.patientId ||

                                            !form.recipientDoctorId ||

                                            form.purpose.trim().length < 10

                                        }

                                    >

                                        {submitting && (

                                            <Spinner

                                                animation="border"

                                                size="sm"

                                                className="me-2"

                                            />

                                        )}

                                        {submitting
                                            ? "Sending..."
                                            : "Send Request"}

                                    </Button>

                                    <Button

                                        variant="outline-secondary"

                                        disabled={submitting}

                                        onClick={() =>
                                            navigate(
                                                REPORT_REQUEST_PATHS.SENT
                                            )
                                        }

                                    >
                                        Cancel
                                    </Button>

                                </div>

                            </Form>

                        </Card.Body>

                    </Card>

                </Col>

                <Col lg={4} className="mt-3 mt-lg-0">

                    <Card className="shadow-sm border-0">

                        <Card.Body>

                            <h5>How it works</h5>

                            <ol className="text-muted">

                                <li className="mb-2">
                                    Select an approved patient.
                                </li>

                                <li className="mb-2">
                                    Select the doctor who owns
                                    the required report.
                                </li>

                                <li className="mb-2">
                                    Provide a valid request purpose.
                                </li>

                                <li className="mb-2">
                                    Wait for the recipient's response.
                                </li>

                                <li>
                                    Obtain patient consent before
                                    accessing the report.
                                </li>

                            </ol>

                            <Alert variant="info" className="mb-0">

                                Sending a request does not grant
                                access to medical documents.

                            </Alert>

                        </Card.Body>

                    </Card>

                </Col>

            </Row>

        </Container>

    );

};

export default CreateReportRequest;