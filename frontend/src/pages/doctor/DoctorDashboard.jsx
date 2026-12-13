import { useEffect } from "react";

import { useDispatch, useSelector } from "react-redux";

import { Link } from "react-router-dom";
import { Button, Card, Col, Row } from "react-bootstrap";

import { FaFileMedical, FaFileUpload, FaInbox } from "react-icons/fa";
import { Users, Send, Search, ContactRound, ArrowRight } from "lucide-react";

import {
  fetchMyPatients,
  fetchSentRequests,
} from "../../redux/slices/relationshipSlice.js";

const DoctorDashboard = () => {
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);

  const { myPatients, sentRequests } = useSelector(
    (state) => state.relationships,
  );

  useEffect(() => {
    const patientsRequest = dispatch(
      fetchMyPatients({
        page: 1,
        limit: 1,
      }),
    );

    const pendingRequest = dispatch(
      fetchSentRequests({
        page: 1,
        limit: 1,
        status: "pending",
      }),
    );

    return () => {
      patientsRequest.abort();
      pendingRequest.abort();
    };
  }, [dispatch]);

  const displayCount = (list) => {
    if (list.loading) return "...";
    if (list.error) return "—";

    return list.pagination.total;
  };

  return (
    <section className="care-page">
      <div className="care-page-header">
        <div>
          <h1>Welcome, {user?.name || "Doctor"}</h1>

          <p>Manage your patients and care relationships.</p>
        </div>
      </div>

      <div className="care-card-grid">
        <Link className="care-stat-card" to="/doctor/my-patients">
          <div className="care-avatar">
            <Users size={25} />
          </div>

          <div>
            <p>Associated Patients</p>

            <h2>{displayCount(myPatients)}</h2>
          </div>

          <ArrowRight size={20} />
        </Link>

        <Link className="care-stat-card" to="/doctor/sent-requests">
          <div className="care-avatar">
            <Send size={25} />
          </div>

          <div>
            <p>Pending Requests</p>

            <h2>{displayCount(sentRequests)}</h2>
          </div>

          <ArrowRight size={20} />
        </Link>
      </div>

      {(myPatients.error || sentRequests.error) && (
        <div className="care-alert care-alert-error">
          Some dashboard statistics could not be loaded.
        </div>
      )}

      <h2 className="care-section-title">Quick Actions</h2>

      <div className="care-card-grid">
        <Link className="care-stat-card" to="/doctor/search-patient">
          <div className="care-avatar">
            <Search size={25} />
          </div>

          <div>
            <h3>Search Patient</h3>
            <p>Establish a new relationship</p>
          </div>

          <ArrowRight size={20} />
        </Link>

        <Link className="care-stat-card" to="/doctor/directory">
          <div className="care-avatar">
            <ContactRound size={25} />
          </div>

          <div>
            <h3>Doctor Directory</h3>
            <p>Browse registered doctors</p>
          </div>

          <ArrowRight size={20} />
        </Link>
      </div>
      <div className="mt-4">
        <h5 className="mb-3">Medical Report Management</h5>

        <Row className="g-3">
          {[
            {
              title: "My Reports",

              description: "View and manage uploaded medical reports.",

              path: "/doctor/reports",

              Icon: FaFileMedical,
            },
            {
              title: "Upload Report",

              description: "Securely upload a new patient report.",

              path: "/doctor/reports/upload",

              Icon: FaFileUpload,
            },
            {
              title: "Received Reports",

              description: "Report sharing will be enabled in a later phase.",

              path: "/doctor/reports/received",

              Icon: FaInbox,
            },
          ].map(({ title, description, path, Icon }) => (
            <Col key={path} md={4}>
              <Card className="report-card h-100">
                <Card.Body>
                  <Icon size={28} className="mb-3 text-success" />

                  <Card.Title>{title}</Card.Title>

                  <Card.Text className="text-muted">{description}</Card.Text>

                  <Button as={Link} to={path} variant="outline-primary">
                    Open
                  </Button>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      </div>
    </section>
  );
};

export default DoctorDashboard;
