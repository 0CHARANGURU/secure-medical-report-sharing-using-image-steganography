import { useEffect } from "react";

import { Row, Col, Card, Button, Alert, Spinner } from "react-bootstrap";

import {
  FaUserMd,
  FaUsers,
  FaUserCheck,
  FaUserTimes,
  FaUserClock,
  FaUserPlus,
} from "react-icons/fa";

import { useDispatch, useSelector } from "react-redux";

import { Link } from "react-router-dom";

import { fetchDashboard } from "../../redux/slices/userSlice.js";

function AdminDashboard() {
  const dispatch = useDispatch();

  const { user } = useSelector((state) => state.auth);

  const { stats, loading, error } = useSelector((state) => state.users);

  useEffect(() => {
    const request = dispatch(fetchDashboard());

    return () => request.abort();
  }, [dispatch]);

  const dashboardCards = [
    {
      title: "Total Doctors",
      value: stats?.totalDoctors,
      icon: FaUserMd,
      color: "primary",
    },

    {
      title: "Total Patients",
      value: stats?.totalPatients,
      icon: FaUsers,
      color: "info",
    },

    {
      title: "Total Accounts",
      value: stats?.totalUsers,
      icon: FaUsers,
      color: "secondary",
    },

    {
      title: "Active Accounts",
      value: stats?.activeUsers,
      icon: FaUserCheck,
      color: "success",
    },

    {
      title: "Inactive Accounts",
      value: stats?.inactiveUsers,
      icon: FaUserTimes,
      color: "danger",
    },

    {
      title: "Pending First Login",
      value: stats?.pendingFirstLogin,
      icon: FaUserClock,
      color: "warning",
    },
  ];

  return (
    <div>
      <div className="page-heading">
        <h2>Admin Dashboard</h2>

        <p className="text-muted">Welcome, {user?.name}</p>
      </div>

      {error && (
        <Alert variant="danger">
          {error}

          <Button
            variant="outline-danger"
            size="sm"
            className="ms-3"
            onClick={() => dispatch(fetchDashboard())}
          >
            Retry
          </Button>
        </Alert>
      )}

      <Row className="g-4 mb-4">
        {dashboardCards.map((card) => {
          const Icon = card.icon;

          return (
            <Col key={card.title} xs={12} sm={6} xl={4}>
              <Card className="stat-card">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-center">
                    <div>
                      <p className="text-muted mb-2">{card.title}</p>

                      <h2 className="mb-0">
                        {loading ? (
                          <Spinner animation="border" size="sm" />
                        ) : (
                          (card.value ?? "—")
                        )}
                      </h2>
                    </div>

                    <div className={`stat-icon text-${card.color}`}>
                      <Icon size={30} />
                    </div>
                  </div>
                </Card.Body>
              </Card>
            </Col>
          );
        })}
      </Row>

      <Card className="admin-card mb-4">
        <Card.Body>
          <h5 className="mb-3">Quick Actions</h5>

          <div className="d-flex flex-wrap gap-3">
            <Button
              as={Link}
              to="/admin/doctors/create"
              className="portal-button"
            >
              <FaUserPlus className="me-2" />
              Create Doctor
            </Button>

            <Button
              as={Link}
              to="/admin/patients/create"
              className="portal-button"
            >
              <FaUserPlus className="me-2" />
              Create Patient
            </Button>

            <Button as={Link} to="/admin/doctors" variant="outline-secondary">
              Manage Doctors
            </Button>

            <Button as={Link} to="/admin/patients" variant="outline-secondary">
              Manage Patients
            </Button>
          </div>
        </Card.Body>
      </Card>

      <Card className="admin-card">
        <Card.Body>
          <h5>Account Information</h5>

          <p>
            <strong>User ID:</strong> {user?.userId}
          </p>

          <p>
            <strong>Email:</strong> {user?.email}
          </p>

          <p className="mb-0">
            <strong>Role:</strong> Administrator
          </p>
        </Card.Body>
      </Card>
    </div>
  );
}

export default AdminDashboard;
