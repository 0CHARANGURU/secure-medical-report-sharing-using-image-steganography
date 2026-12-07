import { useState } from "react";

import {
    UserRound,
    Send,
    LoaderCircle
} from "lucide-react";

import RelationshipStatus from "../common/RelationshipStatus.jsx";

const PatientSearchCard = ({
    patient,
    onSendRequest,
    loading
}) => {
    const [reason, setReason] = useState("");

    const status = patient.relationship?.status;

    const canSendRequest =
        !status ||
        status === "rejected" ||
        status === "revoked";

    const isReRequest =
        status === "rejected" ||
        status === "revoked";

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!canSendRequest || loading) {
            return;
        }

        const success = await onSendRequest({
            patientId: patient._id,
            reason: reason.trim()
        });

        if (success) {
            setReason("");
        }
    };

    return (
        <article className="care-card">

            <div className="care-person-header">

                <div className="care-avatar">
                    <UserRound size={26} />
                </div>

                <div className="care-person-info">
                    <h3>
                        {patient.name || "Patient"}
                    </h3>

                    <p>
                        Patient ID: {patient.patientId}
                    </p>
                </div>

                <RelationshipStatus status={status} />

            </div>

            {canSendRequest && (
                <form
                    className="care-form"
                    onSubmit={handleSubmit}
                >
                    <label htmlFor="relationship-reason">
                        Reason for relationship request
                    </label>

                    <textarea
                        id="relationship-reason"
                        value={reason}
                        onChange={(event) => {
                            setReason(event.target.value);
                        }}
                        placeholder="Enter the purpose of consultation..."
                        maxLength={500}
                        rows={4}
                        disabled={loading}
                    />

                    <small className="care-muted">
                        {reason.length}/500 characters.
                        Avoid including sensitive medical information.
                    </small>

                    <button
                        type="submit"
                        className="care-btn care-btn-primary"
                        disabled={loading}
                    >
                        {loading ? (
                            <LoaderCircle
                                size={17}
                                className="care-spinner"
                            />
                        ) : (
                            <Send size={17} />
                        )}

                        {loading
                            ? "Sending..."
                            : isReRequest
                                ? "Send New Request"
                                : "Send Relationship Request"}
                    </button>

                </form>
            )}

            {status === "pending" && (
                <div className="care-alert care-alert-warning">
                    Waiting for the patient to respond to your request.
                </div>
            )}

            {status === "approved" && (
                <div className="care-alert care-alert-success">
                    This patient is already associated with your account.
                </div>
            )}

        </article>
    );
};

export default PatientSearchCard;