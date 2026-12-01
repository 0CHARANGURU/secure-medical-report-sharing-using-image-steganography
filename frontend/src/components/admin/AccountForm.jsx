import { useState } from "react";

import { Card, Form, Row, Col, Button, Alert, Spinner } from "react-bootstrap";

import { FaUserPlus, FaInfoCircle } from "react-icons/fa";

import { useDispatch, useSelector } from "react-redux";

import { createDoctor, createPatient } from "../../redux/slices/userSlice.js";

import { useNavigate } from "react-router-dom";

import { toast } from "react-toastify";

const commonFields = {
  name: "",
  email: "",
  phone: "",
  address: "",
};

const doctorFields = {
  specialization: "",
  hospitalName: "",
  registrationNumber: "",
  qualification: "",
};

const patientFields = {
  dateOfBirth: "",
  gender: "",
  bloodGroup: "Unknown",
};

const getInitialForm = (role) => ({
  ...commonFields,

  ...(role === "doctor" ? doctorFields : patientFields),
});

function AccountForm({ role }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { submitting } = useSelector((state) => state.users);

  const isDoctor = role === "doctor";

  const roleName = isDoctor ? "Doctor" : "Patient";

  const [formData, setFormData] = useState(() => getInitialForm(role));

  const [formError, setFormError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,

      [name]: value,
    }));

    setFormError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!/^\+?[0-9]{10,15}$/.test(formData.phone.trim())) {
      setFormError("Enter a valid phone number");

      return;
    }

    if (!isDoctor && new Date(formData.dateOfBirth) > new Date()) {
      setFormError("Date of birth cannot be in the future");

      return;
    }

    const payload = Object.fromEntries(
      Object.entries(formData).map(([key, value]) => [key, value.trim()]),
    );

    payload.email = payload.email.toLowerCase();

    try {
      const action = isDoctor ? createDoctor(payload) : createPatient(payload);

      const response = await dispatch(action).unwrap();

      const userId = response.data.user.userId;

      if (response.data.emailSent) {
        toast.success(
          `${roleName} ${userId} created. Credentials accepted by email server.`,
        );
      } else {
        toast.warning(
          `${roleName} ${userId} created, but email failed. Use Resend Credentials.`,
        );
      }

      navigate(`/admin/${role}s`);
    } catch (error) {
      const message =
        typeof error === "string" ? error : "Account creation failed";

      setFormError(message);
    }
  };

  const handleReset = () => {
    setFormData(getInitialForm(role));

    setFormError("");
  };

  const renderInput = (
    name,
    label,
    type = "text",
    required = true,
    maxLength = 150,
  ) => (
    <Col md={6}>
      <Form.Group controlId={name}>
        <Form.Label>
          {label}

          {required && <span className="text-danger ms-1">*</span>}
        </Form.Label>

        <Form.Control
          type={type}
          name={name}
          value={formData[name]}
          onChange={handleChange}
          placeholder={`Enter ${label.toLowerCase()}`}
          required={required}
          maxLength={maxLength}
          disabled={submitting}
          autoComplete="off"
        />
      </Form.Group>
    </Col>
  );

  return (
    <div>
      <div className="page-heading">
        <h2>Create {roleName}</h2>

        <p className="text-muted">Register a new {role} account.</p>
      </div>

      <Card className="admin-card">
        <Card.Body className="p-4">
          {formError && <Alert variant="danger">{formError}</Alert>}

          <Form onSubmit={handleSubmit}>
            <h5 className="form-section-heading">Personal Information</h5>

            <Row className="g-3 mb-4">
              {renderInput("name", "Full Name", "text", true, 100)}

              {renderInput("email", "Email Address", "email", true, 254)}

              {renderInput("phone", "Phone Number", "tel", true, 16)}

              <Col md={6}>
                <Form.Group controlId="address">
                  <Form.Label>Address</Form.Label>

                  <Form.Control
                    as="textarea"
                    rows={2}
                    name="address"
                    value={formData.address}
                    onChange={handleChange}
                    placeholder="Enter address"
                    maxLength={500}
                    disabled={submitting}
                  />
                </Form.Group>
              </Col>
            </Row>

            <h5 className="form-section-heading">
              {isDoctor ? "Professional Information" : "Patient Information"}
            </h5>

            <Row className="g-3 mb-4">
              {isDoctor ? (
                <>
                  {renderInput(
                    "specialization",
                    "Specialization",
                    "text",
                    true,
                    100,
                  )}

                  {renderInput("hospitalName", "Hospital Name")}

                  {renderInput(
                    "registrationNumber",
                    "Registration Number",
                    "text",
                    true,
                    100,
                  )}

                  {renderInput("qualification", "Qualification")}
                </>
              ) : (
                <>
                  <Col md={6}>
                    <Form.Group controlId="dateOfBirth">
                      <Form.Label>Date of Birth *</Form.Label>

                      <Form.Control
                        type="date"
                        name="dateOfBirth"
                        value={formData.dateOfBirth}
                        onChange={handleChange}
                        max={new Date().toISOString().split("T")[0]}
                        disabled={submitting}
                        required
                      />
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="gender">
                      <Form.Label>Gender *</Form.Label>

                      <Form.Select
                        name="gender"
                        value={formData.gender}
                        onChange={handleChange}
                        disabled={submitting}
                        required
                      >
                        <option value="">Select Gender</option>

                        <option value="Male">Male</option>

                        <option value="Female">Female</option>

                        <option value="Other">Other</option>

                        <option value="Not Specified">Not Specified</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>

                  <Col md={6}>
                    <Form.Group controlId="bloodGroup">
                      <Form.Label>Blood Group</Form.Label>

                      <Form.Select
                        name="bloodGroup"
                        value={formData.bloodGroup}
                        onChange={handleChange}
                        disabled={submitting}
                      >
                        {[
                          "Unknown",
                          "A+",
                          "A-",
                          "B+",
                          "B-",
                          "AB+",
                          "AB-",
                          "O+",
                          "O-",
                        ].map((group) => (
                          <option key={group} value={group}>
                            {group}
                          </option>
                        ))}
                      </Form.Select>
                    </Form.Group>
                  </Col>
                </>
              )}
            </Row>

            <Alert variant="info">
              <FaInfoCircle className="me-2" />
              The system automatically generates the {roleName} ID and temporary
              password. Credentials will be sent to the registered email
              address.
            </Alert>

            <div className="d-flex flex-wrap gap-3">
              <Button
                type="submit"
                className="portal-button"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Spinner size="sm" animation="border" className="me-2" />
                    Creating Account...
                  </>
                ) : (
                  <>
                    <FaUserPlus className="me-2" />
                    Create {roleName} Account
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="outline-secondary"
                onClick={handleReset}
                disabled={submitting}
              >
                Reset
              </Button>

              <Button
                type="button"
                variant="outline-danger"
                onClick={() => navigate(`/admin/${role}s`)}
                disabled={submitting}
              >
                Cancel
              </Button>
            </div>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
}

export default AccountForm;
