import { useEffect, useState } from "react";

import {
  Card,
  Table,
  Button,
  Form,
  InputGroup,
  Row,
  Col,
  Alert,
  Spinner,
  Badge,
} from "react-bootstrap";

import {
  FaSearch,
  FaEye,
  FaUserPlus,
  FaUserCheck,
  FaUserTimes,
  FaEnvelope,
  FaSync,
} from "react-icons/fa";

import { useDispatch, useSelector } from "react-redux";

import { Link } from "react-router-dom";

import { toast } from "react-toastify";

import {
  fetchDoctors,
  fetchPatients,
  updateAccountStatus,
  resendCredentials,
} from "../../redux/slices/userSlice.js";

import StatusBadge from "../common/StatusBadge.jsx";

import ConfirmModal from "../common/ConfirmModal.jsx";

function AccountTable({ role }) {
  const dispatch = useDispatch();

  const isDoctor = role === "doctor";

  const roleName = isDoctor ? "Doctor" : "Patient";

  const {
    doctors,

    patients,

    loading,

    submitting,

    error,
  } = useSelector((state) => state.users);

  const accounts = isDoctor ? doctors : patients;

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");

  const [confirmation, setConfirmation] = useState(null);

  const loadAccounts = () => {
    return dispatch(isDoctor ? fetchDoctors() : fetchPatients());
  };

  useEffect(() => {
    const request = dispatch(
      role === "doctor" ? fetchDoctors() : fetchPatients(),
    );

    return () => request.abort();
  }, [dispatch, role]);

  // Search and filter accounts

  const filteredAccounts = accounts.filter((profile) => {
    const user = profile.userId;

    if (!user) {
      return false;
    }

    const query = search.trim().toLowerCase();

    const searchableText = [
      user.name,

      user.userId,

      user.email,

      profile.phone,

      profile.specialization,

      profile.hospitalName,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch = searchableText.includes(query);

    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" && user.isActive) ||
      (statusFilter === "inactive" && !user.isActive) ||
      (statusFilter === "pending" && user.mustChangePassword);

    return matchesSearch && matchesStatus;
  });

  const handleConfirm = async () => {
    if (!confirmation) {
      return;
    }

    const { type, user } = confirmation;

    try {
      if (type === "status") {
        const response = await dispatch(
          updateAccountStatus({
            id: user._id,

            isActive: !user.isActive,
          }),
        ).unwrap();

        toast.success(response.message);
      }

      if (type === "resend") {
        const response = await dispatch(resendCredentials(user._id)).unwrap();

        if (response.data.emailSent) {
          toast.success("New credentials accepted by email server");
        } else {
          toast.warning("Password regenerated but email failed. Please retry.");
        }
      }

      setConfirmation(null);

      loadAccounts();
    } catch (error) {
      toast.error(typeof error === "string" ? error : "Operation failed");
    }
  };

  const formatDate = (value) => {
    if (!value) {
      return "Not Available";
    }

    return new Date(value).toLocaleDateString("en-IN", { timeZone: "UTC" });
  };

  return (
    <div>
      <div className="page-heading d-flex flex-wrap justify-content-between align-items-center gap-3">
        <div>
          <h2>Manage {roleName}s</h2>

          <p className="text-muted">View and manage registered {role}s.</p>
        </div>

        <Button
          as={Link}
          to={`/admin/${role}s/create`}
          className="portal-button"
        >
          <FaUserPlus className="me-2" />
          Add {roleName}
        </Button>
      </div>

      <Card className="admin-card">
        <Card.Body>
          <Row className="g-3 mb-4">
            <Col md={7}>
              <InputGroup>
                <InputGroup.Text>
                  <FaSearch />
                </InputGroup.Text>

                <Form.Control
                  placeholder="Search by name, ID, email or phone"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  aria-label="Search accounts"
                />
              </InputGroup>
            </Col>

            <Col md={3}>
              <Form.Select
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                aria-label="Filter account status"
              >
                <option value="all">All Accounts</option>

                <option value="active">Active</option>

                <option value="inactive">Inactive</option>

                <option value="pending">Pending First Login</option>
              </Form.Select>
            </Col>

            <Col md={2}>
              <Button
                variant="outline-secondary"
                className="w-100"
                onClick={loadAccounts}
                disabled={loading || submitting}
              >
                <FaSync className="me-2" />
                Refresh
              </Button>
            </Col>
          </Row>

          {error && <Alert variant="danger">{error}</Alert>}

          <div className="mb-3 text-muted">
            Showing {filteredAccounts.length} of {accounts.length} accounts
          </div>

          {loading ? (
            <div className="text-center py-5">
              <Spinner animation="border" />

              <p className="mt-3 text-muted">Loading accounts...</p>
            </div>
          ) : (
            <Table responsive hover className="account-table align-middle">
              <thead>
                <tr>
                  <th>{roleName} ID</th>

                  <th>Name / Email</th>

                  <th>{isDoctor ? "Specialization" : "Date of Birth"}</th>

                  <th>Phone</th>

                  <th>Status</th>

                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredAccounts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      No accounts found.
                    </td>
                  </tr>
                )}

                {filteredAccounts.map((profile) => {
                  const user = profile.userId;

                  return (
                    <tr key={profile._id}>
                      <td className="fw-semibold">{user.userId}</td>

                      <td>
                        <div className="fw-semibold">{user.name}</div>

                        <small className="text-muted">{user.email}</small>
                      </td>

                      <td>
                        {isDoctor
                          ? profile.specialization
                          : formatDate(profile.dateOfBirth)}
                      </td>

                      <td>{profile.phone}</td>

                      <td>
                        <StatusBadge isActive={user.isActive} />

                        {user.mustChangePassword && (
                          <div className="mt-1">
                            <Badge bg="warning" text="dark">
                              Pending Setup
                            </Badge>
                          </div>
                        )}
                      </td>

                      <td>
                        <div className="d-flex gap-2">
                          <Button
                            as={Link}
                            to={`/admin/${role}s/${user._id}`}
                            variant="outline-primary"
                            size="sm"
                            title="View Details"
                            aria-label="View details"
                          >
                            <FaEye />
                          </Button>

                          <Button
                            variant={
                              user.isActive
                                ? "outline-danger"
                                : "outline-success"
                            }
                            size="sm"
                            disabled={submitting}
                            title={user.isActive ? "Deactivate" : "Activate"}
                            aria-label={
                              user.isActive
                                ? "Deactivate account"
                                : "Activate account"
                            }
                            onClick={() =>
                              setConfirmation({
                                type: "status",
                                user,
                              })
                            }
                          >
                            {user.isActive ? <FaUserTimes /> : <FaUserCheck />}
                          </Button>

                          <Button
                            variant="outline-secondary"
                            size="sm"
                            title="Resend Credentials"
                            aria-label="Resend credentials"
                            disabled={
                              submitting ||
                              !user.isActive ||
                              !user.mustChangePassword
                            }
                            onClick={() =>
                              setConfirmation({
                                type: "resend",
                                user,
                              })
                            }
                          >
                            <FaEnvelope />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </Table>
          )}
        </Card.Body>
      </Card>

      <ConfirmModal
        show={Boolean(confirmation)}
        title={
          confirmation?.type === "resend"
            ? "Resend Credentials"
            : confirmation?.user.isActive
              ? "Deactivate Account"
              : "Activate Account"
        }
        message={
          confirmation?.type === "resend"
            ? `Generate a new temporary password for ${confirmation?.user.name}? The previous password will become invalid.`
            : `Are you sure you want to ${confirmation?.user.isActive ? "deactivate" : "activate"} ${confirmation?.user.name}'s account?`
        }
        confirmText={
          confirmation?.type === "resend"
            ? "Resend"
            : confirmation?.user.isActive
              ? "Deactivate"
              : "Activate"
        }
        variant={
          confirmation?.type === "status" && confirmation?.user.isActive
            ? "danger"
            : "primary"
        }
        onConfirm={handleConfirm}
        onCancel={() => setConfirmation(null)}
        loading={submitting}
      />
    </div>
  );
}

export default AccountTable;
