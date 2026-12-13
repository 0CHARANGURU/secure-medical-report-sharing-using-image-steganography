
import {
  useEffect,
  useRef,
  useState,
} from "react";

import {
  Alert,
  Button,
  Col,
  Form,
  ProgressBar,
  Row,
  Spinner,
} from "react-bootstrap";

import {
  FaFileUpload,
  FaShieldAlt,
} from "react-icons/fa";

import {
  REPORT_TYPES,
  MAX_REPORT_SIZE,
  MAX_REPORT_SIZE_MB,
  MAX_COVER_IMAGE_SIZE,
  MAX_COVER_IMAGE_SIZE_MB,
} from "../../constants/reportConstants.js";

import {
  uploadReportAPI,
} from "../../services/reportService.js";

import {
  getReportErrorMessage,
  formatFileSize,
} from "../../utils/reportUtils.js";

const INITIAL_FORM = {
  patientId: "",
  title: "",
  description: "",
  reportType: "other",
};

const ReportUploadForm = ({
  patients = [],
  initialPatientId = "",
  onSuccess,
}) => {
  const [form, setForm] = useState({
    ...INITIAL_FORM,
    patientId: patients.some(
      (patient) =>
        patient.id === initialPatientId
    )
      ? initialPatientId
      : "",
  });

  const [report, setReport] = useState(null);

  const [coverImage, setCoverImage] =
    useState(null);

  const [uploading, setUploading] =
    useState(false);

  const [progress, setProgress] =
    useState(null);

  const [processing, setProcessing] =
    useState(false);

  const [error, setError] = useState("");

  const [coverPreview, setCoverPreview] =
    useState("");

  const requestRef = useRef(null);

  const mountedRef = useRef(true);

  const formRef = useRef(null);

  // ========================================
  // CLEANUP REQUEST ON UNMOUNT
  // ========================================

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;

      requestRef.current?.abort();
    };
  }, []);

  // ========================================
  // COVER IMAGE PREVIEW
  // ========================================

  useEffect(() => {
    if (!coverImage) {
      setCoverPreview("");
      return;
    }

    const url = URL.createObjectURL(
      coverImage
    );

    setCoverPreview(url);

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [coverImage]);

  // ========================================
  // HANDLE FORM VALUES
  // ========================================

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,

      [name]: value,
    }));

    setError("");
  };

  // ========================================
  // VALIDATE REPORT FILE
  // ========================================

  const handleReportChange = (event) => {
    const file = event.target.files?.[0];

    setReport(null);

    setError("");

    if (!file) return;

    if (!/\.(pdf|txt)$/i.test(file.name)) {
      setError(
        "Only PDF and TXT reports are allowed"
      );

      event.target.value = "";

      return;
    }

    if (
      file.size === 0 ||
      file.size > MAX_REPORT_SIZE
    ) {
      setError(
        `Report must be non-empty and not exceed ${MAX_REPORT_SIZE_MB} MB`
      );

      event.target.value = "";

      return;
    }

    setReport(file);
  };

  // ========================================
  // VALIDATE COVER IMAGE
  // ========================================

  const handleCoverChange = (event) => {
    const file = event.target.files?.[0];

    setCoverImage(null);

    setError("");

    if (!file) return;

    if (
      !/\.png$/i.test(file.name) ||
      file.type !== "image/png"
    ) {
      setError(
        "Cover image must be a PNG image"
      );

      event.target.value = "";

      return;
    }

    if (
      file.size === 0 ||
      file.size > MAX_COVER_IMAGE_SIZE
    ) {
      setError(
        `Cover image must be non-empty and not exceed ${MAX_COVER_IMAGE_SIZE_MB} MB`
      );

      event.target.value = "";

      return;
    }

    setCoverImage(file);
  };

  // ========================================
  // FORM VALIDATION
  // ========================================

  const validateForm = () => {
    if (
      !patients.some(
        (patient) =>
          patient.id === form.patientId
      )
    ) {
      return "Select an approved patient";
    }

    if (
      form.title.trim().length < 3 ||
      form.title.trim().length > 150
    ) {
      return "Report title must contain 3 to 150 characters";
    }

    if (form.description.length > 2000) {
      return "Description cannot exceed 2000 characters";
    }

    if (
      !REPORT_TYPES.some(
        (type) =>
          type.value === form.reportType
      )
    ) {
      return "Invalid report type";
    }

    if (!report) {
      return "Select a medical report";
    }

    if (!coverImage) {
      return "Select a PNG cover image";
    }

    return "";
  };

  // ========================================
  // SUBMIT REPORT
  // ========================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (requestRef.current) return;

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    const controller =
      new AbortController();

    requestRef.current = controller;

    setUploading(true);

    setProgress(null);

    setProcessing(false);

    setError("");

    try {
      const formData = new FormData();

      formData.append(
        "patientId",
        form.patientId
      );

      formData.append(
        "title",
        form.title.trim()
      );

      formData.append(
        "description",
        form.description.trim()
      );

      formData.append(
        "reportType",
        form.reportType
      );

      formData.append("report", report);

      formData.append(
        "cover_image",
        coverImage
      );

      const result = await uploadReportAPI(
        formData,
        {
          signal: controller.signal,

          onUploadProgress: (event) => {
            if (!mountedRef.current) return;

            if (event.total) {
              const percentage = Math.min(
                100,

                Math.round(
                  (event.loaded / event.total) *
                    100
                )
              );

              setProgress(percentage);

              if (percentage === 100) {
                setProcessing(true);
              }
            }
          },
        }
      );

      if (
        controller.signal.aborted ||
        !mountedRef.current
      ) {
        return;
      }

      if (
        !result?._id ||
        result.status !== "active"
      ) {
        throw new Error(
          "Report upload completion could not be confirmed"
        );
      }

      setForm({ ...INITIAL_FORM });

      setReport(null);

      setCoverImage(null);

      formRef.current?.reset();

      onSuccess?.(result);
    } catch (requestError) {
      if (
        controller.signal.aborted ||
        !mountedRef.current
      ) {
        return;
      }

      const message =
        await getReportErrorMessage(
          requestError,
          "Medical report upload failed"
        );

      if (mountedRef.current) {
        setError(message);
      }
    } finally {
      if (
        requestRef.current === controller
      ) {
        requestRef.current = null;
      }

      if (mountedRef.current) {
        setUploading(false);

        setProcessing(false);

        setProgress(null);
      }
    }
  };

  // ========================================
  // CANCEL CLIENT REQUEST
  // ========================================

  const handleCancel = () => {
    requestRef.current?.abort();

    setError(
      "Request cancelled in this browser. The server may still finish processing. Check My Reports before uploading again."
    );
  };

  return (
    <Form
      ref={formRef}
      onSubmit={handleSubmit}
      noValidate
    >
      {error && (
        <Alert variant="danger">
          {error}
        </Alert>
      )}

      <fieldset disabled={uploading}>
        <Form.Group className="mb-3">
          <Form.Label htmlFor="report-patient">
            Select patient *
          </Form.Label>

          <Form.Select
            id="report-patient"
            name="patientId"
            value={form.patientId}
            onChange={handleChange}
          >
            <option value="">
              Choose approved patient
            </option>

            {patients.map((patient) => (
              <option
                key={patient.id}
                value={patient.id}
              >
                {patient.name}
                {patient.patientCode
                  ? ` — ${patient.patientCode}`
                  : ""}
              </option>
            ))}
          </Form.Select>
        </Form.Group>

        <Row>
          <Col md={7}>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="report-title">
                Report title *
              </Form.Label>

              <Form.Control
                id="report-title"
                name="title"
                value={form.title}
                maxLength={150}
                placeholder="Enter medical report title"
                onChange={handleChange}
              />
            </Form.Group>
          </Col>

          <Col md={5}>
            <Form.Group className="mb-3">
              <Form.Label htmlFor="report-type">
                Report type
              </Form.Label>

              <Form.Select
                id="report-type"
                name="reportType"
                value={form.reportType}
                onChange={handleChange}
              >
                {REPORT_TYPES.map((type) => (
                  <option
                    key={type.value}
                    value={type.value}
                  >
                    {type.label}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
        </Row>

        <Form.Group className="mb-3">
          <Form.Label htmlFor="report-description">
            Description
          </Form.Label>

          <Form.Control
            id="report-description"
            as="textarea"
            rows={4}
            name="description"
            maxLength={2000}
            value={form.description}
            onChange={handleChange}
            placeholder="Enter report description"
          />

          <Form.Text>
            {form.description.length}/2000
          </Form.Text>
        </Form.Group>

        <Row>
          <Col md={6}>
            <div className="report-file-input">
              <Form.Group>
                <Form.Label htmlFor="medical-file">
                  Medical report *
                </Form.Label>

                <Form.Control
                  id="medical-file"
                  type="file"
                  accept=".pdf,.txt,application/pdf,text/plain"
                  onChange={handleReportChange}
                />

                <Form.Text>
                  PDF or TXT · Maximum{" "}
                  {MAX_REPORT_SIZE_MB} MB
                </Form.Text>
              </Form.Group>

              {report && (
                <div className="small text-success mt-3">
                  {report.name} —{" "}
                  {formatFileSize(report.size)}
                </div>
              )}
            </div>
          </Col>

          <Col md={6}>
            <div className="report-file-input">
              <Form.Group>
                <Form.Label htmlFor="cover-file">
                  Cover image *
                </Form.Label>

                <Form.Control
                  id="cover-file"
                  type="file"
                  accept=".png,image/png"
                  onChange={handleCoverChange}
                />

                <Form.Text>
                  PNG only · Maximum{" "}
                  {MAX_COVER_IMAGE_SIZE_MB} MB
                </Form.Text>
              </Form.Group>

              {coverImage && (
                <div className="small text-success mt-3">
                  {coverImage.name} —{" "}
                  {formatFileSize(
                    coverImage.size
                  )}
                </div>
              )}

              {coverPreview && (
                <img
                  src={coverPreview}
                  alt="Selected cover image"
                  className="report-cover-preview"
                />
              )}
            </div>
          </Col>
        </Row>

        <Alert
          variant="info"
          className="mt-4"
        >
          <FaShieldAlt className="me-2" />

          The medical report will be encrypted
          and embedded inside the selected PNG.
          The cover must have sufficient
          embedding capacity.
        </Alert>
      </fieldset>

      {uploading && (
        <div
          className="mb-4"
          aria-live="polite"
        >
          {processing ? (
            <>
              <ProgressBar
                animated
                striped
                now={100}
                variant="info"
              />

              <div className="mt-2 small">
                <Spinner
                  animation="border"
                  size="sm"
                  className="me-2"
                />

                Upload transferred. Server is
                encrypting, storing and verifying
                the report.
              </div>
            </>
          ) : progress === null ? (
            <div>
              <Spinner
                animation="border"
                size="sm"
                className="me-2"
              />

              Uploading and processing report...
            </div>
          ) : (
            <>
              <ProgressBar
                now={progress}
                label={`${progress}%`}
              />

              <small>
                Sending files to the server...
              </small>
            </>
          )}
        </div>
      )}

      <div className="d-flex gap-2 flex-wrap">
        <Button
          type="submit"
          className="report-primary-button"
          disabled={
            uploading || patients.length === 0
          }
        >
          {uploading ? (
            <>
              <Spinner
                animation="border"
                size="sm"
                className="me-2"
              />

              Processing...
            </>
          ) : (
            <>
              <FaFileUpload className="me-2" />

              Upload Secure Report
            </>
          )}
        </Button>

        {uploading && (
          <Button
            type="button"
            variant="outline-danger"
            onClick={handleCancel}
          >
            Cancel Request
          </Button>
        )}
      </div>
    </Form>
  );
};

export default ReportUploadForm;
