import { useEffect } from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import { Link } from "react-router-dom";

import {
    Users,
    UserRoundPlus,
    ArrowRight,
    ShieldCheck
} from "lucide-react";

import {
    fetchMyDoctors,
    fetchReceivedRequests
} from "../../redux/slices/relationshipSlice.js";

const PatientDashboard = () => {
    const dispatch = useDispatch();

    const user = useSelector(
        (state) => state.auth.user
    );

    const {
        myDoctors,
        receivedRequests
    } = useSelector(
        (state) => state.relationships
    );

    useEffect(() => {
        const doctorsRequest = dispatch(
            fetchMyDoctors({
                page: 1,
                limit: 1
            })
        );

        const pendingRequest = dispatch(
            fetchReceivedRequests({
                page: 1,
                limit: 1,
                status: "pending"
            })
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

                    <h1>
                        Welcome, {user?.name || "Patient"}
                    </h1>

                    <p>
                        Manage your doctor relationships
                        and incoming requests.
                    </p>

                </div>
            </div>

            <div className="care-card-grid">

                <Link
                    className="care-stat-card"
                    to="/patient/my-doctors"
                >
                    <div className="care-avatar">
                        <Users size={25} />
                    </div>

                    <div>
                        <p>Associated Doctors</p>

                        <h2>
                            {displayCount(myDoctors)}
                        </h2>
                    </div>

                    <ArrowRight size={20} />
                </Link>

                <Link
                    className="care-stat-card"
                    to="/patient/relationship-requests"
                >
                    <div className="care-avatar">
                        <UserRoundPlus size={25} />
                    </div>

                    <div>
                        <p>Pending Requests</p>

                        <h2>
                            {displayCount(receivedRequests)}
                        </h2>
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

                        <p>
                            You control which doctors are
                            associated with your account.
                        </p>
                    </div>

                </div>

                <p className="care-muted">
                    Approving a doctor relationship does not
                    automatically authorize medical report sharing.
                    You can revoke an existing care relationship
                    from the My Doctors page.
                </p>

            </article>

        </section>
    );
};

export default PatientDashboard;