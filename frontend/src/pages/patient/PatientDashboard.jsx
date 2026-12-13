import { useEffect } from "react";

import { useDispatch, useSelector } from "react-redux";
import { Card, Button } from "react-bootstrap";

import { FaFileMedical } from "react-icons/fa";
import { Link } from "react-router-dom";

import { Users, UserRoundPlus, ArrowRight, ShieldCheck } from "lucide-react";

import {
  fetchMyDoctors,
  fetchReceivedRequests,
} from "../../redux/slices/relationshipSlice.js";

const PatientDashboard = () => {
  const dispatch = useDispatch();

  const user = useSelector((state) => state.auth.user);

  const { myDoctors, receivedRequests } = useSelector(
    (state) => state.relationships,
  );

  useEffect(() => {
    const doctorsRequest = dispatch(
      fetchMyDoctors({
        page: 1,
        limit: 1,
      }),
    );

    const pendingRequest = dispatch(
      fetchReceivedRequests({
        page: 1,
        limit: 1,
        status: "pending",
      }),
    );

    return () => {
      doctorsRequest.abort();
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
          <h1>Welcome, {user?.name || "Patient"}</h1>

          <p>Manage your doctor relationships and incoming requests.</p>
        </div>
      </div>

      <div className="care-card-grid">
        <Link className="care-stat-card" to="/patient/my-doctors">
          <div className="care-avatar">
            <Users size={25} />
          </div>

          <div>
            <p>Associated Doctors</p>

            <h2>{displayCount(myDoctors)}</h2>
          </div>

          <ArrowRight size={20} />
        </Link>

        <Link className="care-stat-card" to="/patient/relationship-requests">
          <div className="care-avatar">
            <UserRoundPlus size={25} />
          </div>

          <div>
            <p>Pending Requests</p>

            <h2>{displayCount(receivedRequests)}</h2>
          </div>

          <ArrowRight size={20} />
        </Link>
      </div>

      {(myDoctors.error || receivedRequests.error) && (
        <div className="care-alert care-alert-error">
          Some dashboard statistics could not be loaded.
        </div>
      )}

      <article className="care-card">
        <div className="care-person-header">
          <div className="care-avatar">
            <ShieldCheck size={26} />
          </div>

          <div>
            <h3>Your Privacy and Consent</h3>

            <p>You control which doctors are associated with your account.</p>
          </div>
        </div>

        <p className="care-muted">
          Approving a doctor relationship does not automatically authorize
          medical report sharing. You can revoke an existing care relationship
          from the My Doctors page.
        </p>
      </article>
      <Card className="report-card mt-4">
        <Card.Body>
          <FaFileMedical size={30} className="text-success mb-3" />

          <Card.Title>My Medical Reports</Card.Title>

          <Card.Text className="text-muted">
            Access the medical reports uploaded for you by your doctors.
          </Card.Text>

          <Button
            as={Link}
            to="/patient/reports"
            className="report-primary-button"
          >
            View Medical Reports
          </Button>
        </Card.Body>
      </Card>
    </section>
  );
};

export default PatientDashboard;
