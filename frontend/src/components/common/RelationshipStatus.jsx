const statusLabels = {
    pending: "Pending",
    approved: "Approved",
    rejected: "Rejected",
    revoked: "Revoked"
};

const RelationshipStatus = ({ status }) => {
    const safeStatus = Object.hasOwn(
        statusLabels,
        status
    )
        ? status
        : "none";

    return (
        <span
            className={`relationship-status status-${safeStatus}`}
        >
            {statusLabels[safeStatus] || "Not Associated"}
        </span>
    );
};

export default RelationshipStatus;  