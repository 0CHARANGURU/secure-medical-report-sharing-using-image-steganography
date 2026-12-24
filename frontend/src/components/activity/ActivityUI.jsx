import {
    Alert,
    Badge,
    Button,
    Form,
    Spinner
} from "react-bootstrap";

import {
    activityLabel
} from "../../constants/activityConstants.js";

// Date formatting.

export function activityDate(value) {
    if (
        !value ||
        !Number.isFinite(Date.parse(value))
    ) {
        return "—";
    }

    return new Date(value).toLocaleString();
}

// Loader.

export function ActivityLoading({
    label = "Loading activity..."
}) {
    return (
        <div className="activity-state" role="status">

            <Spinner
                animation="border"
                size="sm"
                className="me-2"
            />

            {label}

        </div>
    );
}

// Error message.

export function ActivityError({
    error,
    onRetry
}) {
    return (
        <Alert variant="danger" className="mb-3">

            {error || "Unable to load activity."}

            {onRetry && (
                <Button
                    variant="outline-danger"
                    size="sm"
                    className="ms-3"
                    onClick={onRetry}
                >
                    Retry
                </Button>
            )}

        </Alert>
    );
}

// Audit outcome badge.

export function OutcomeBadge({ outcome }) {
    const variant = {
        SUCCESS: "success",
        DENIED: "warning",
        FAILED: "danger"
    }[outcome] || "secondary";

    return (
        <Badge
            bg={variant}
            text={
                outcome === "DENIED"
                    ? "dark"
                    : undefined
            }
        >
            {activityLabel(outcome)}
        </Badge>
    );
}

// Pagination.

export function ActivityPagination({
    page,
    limit,
    pagination,
    onPage,
    onLimit,
    disabled
}) {
    const lastPage = Math.min(
        500,
        Math.max(
            1,
            pagination?.totalPages || 1
        )
    );

    return (
        <div className="activity-pagination">

            <div className="small text-secondary">

                {pagination
                    ? pagination.total.toLocaleString() +
                      " record(s)"
                    : "—"}

                {pagination?.totalPages > 500 &&
                    " · First 500 pages available; refine filters"}

            </div>

            <div className="d-flex align-items-center flex-wrap gap-2">

                <Form.Label
                    htmlFor="activity-page-size"
                    className="small mb-0"
                >
                    Rows
                </Form.Label>

                <Form.Select
                    id="activity-page-size"
                    size="sm"
                    style={{ width: "auto" }}
                    value={limit}
                    disabled={disabled}
                    onChange={(event) =>
                        onLimit(Number(event.target.value))
                    }
                >
                    {[10, 20, 50, 100].map((number) => (
                        <option key={number} value={number}>
                            {number}
                        </option>
                    ))}
                </Form.Select>

                <Button
                    variant="outline-secondary"
                    size="sm"
                    disabled={disabled || page <= 1}
                    onClick={() => onPage(page - 1)}
                >
                    Previous
                </Button>

                <span
                    className="small"
                    aria-live="polite"
                >
                    Page {page} of {lastPage}
                </span>

                <Button
                    variant="outline-secondary"
                    size="sm"
                    disabled={
                        disabled ||
                        !pagination ||
                        page >= lastPage
                    }
                    onClick={() => onPage(page + 1)}
                >
                    Next
                </Button>

            </div>

        </div>
    );
}