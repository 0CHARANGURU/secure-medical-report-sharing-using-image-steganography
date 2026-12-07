import {
    UserRound,
    Check,
    X,
    ShieldOff
} from "lucide-react";

import RelationshipStatus from "../common/RelationshipStatus.jsx";

const formatDate = (value) => {
    if (!value) {
        return "—";
    }

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleString("en-IN");
};

const RelationshipRequestCard = ({
    relationship,
    personType = "doctor",
    onApprove,
    onReject,
    onRevoke,
    loading = false
}) => {
    const person = relationship[personType];

    const {
        status,
        reason,
        requestedAt,
        respondedAt,
        revokedAt
    } = relationship;

    const isPending = status === "pending";

    const isApproved = status === "approved";

    return (
        <article className="care-card">

            <div className="care-person-header">

                <div className="care-avatar">
                    <UserRound size={25} />
                </div>

                <div className="care-person-info">

                    <h3>
                        {person?.name || "Account unavailable"}
                    </h3>

                    <p>
                        {personType === "doctor"
                            ? "Doctor ID"
                            : "Patient ID"
                        }: {person?.userId || "—"}
                    </p>

                </div>

                <RelationshipStatus status={status} />

            </div>

            {reason && (
                <div className="care-reason">
                    <strong>Request reason</strong>
                    <p>{reason}</p>
                </div>
            )}

            <div className="care-details">

                <div>
                    <span>Requested</span>
                    <strong>
                        {formatDate(requestedAt)}
                    </strong>
                </div>

                {respondedAt && (
                    <div>
                        <span>Responded</span>
                        <strong>
                            {formatDate(respondedAt)}
                        </strong>
                    </div>
                )}

                {revokedAt && (
                    <div>
                        <span>Revoked</span>
                        <strong>
                            {formatDate(revokedAt)}
                        </strong>
                    </div>
                )}

            </div>

            {isPending && (onApprove || onReject) && (
                <div className="care-card-actions">

                    {onApprove && (
                        <button
                            type="button"
                            className="care-btn care-btn-primary"
                            disabled={loading || !person}
                            onClick={() => {
                                onApprove(relationship);
                            }}
                        >
                            <Check size={17} />
                            Approve
                        </button>
                    )}

                    {onReject && (
                        <button
                            type="button"
                            className="care-btn care-btn-danger-outline"
                            disabled={loading}
                            onClick={() => {
                                onReject(relationship);
                            }}
                        >
                            <X size={17} />
                            Reject
                        </button>
                    )}

                </div>
            )}

            {isApproved && onRevoke && (
                <div className="care-card-actions">

                    <button
                        type="button"
                        className="care-btn care-btn-danger-outline"
                        disabled={loading}
                        onClick={() => {
                            onRevoke(relationship);
                        }}
                    >
                        <ShieldOff size={17} />
                        Revoke Relationship
                    </button>

                </div>
            )}

        </article>
    );
};

export default RelationshipRequestCard;