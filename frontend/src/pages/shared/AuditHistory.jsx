import {
    useEffect,
    useMemo,
    useState
} from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    Button,
    Card,
    Form,
    Table
} from "react-bootstrap";

import {
    FaHistory,
    FaSyncAlt,
    FaFilter
} from "react-icons/fa";

import {
    AUDIT_ACTIONS,
    AUDIT_OUTCOMES,
    AUDIT_ACTOR_ROLES,
    OBJECT_ID_PATTERN,
    activityIdentity,
    activityLabel
} from "../../constants/activityConstants.js";

import {
    fetchAuditLogs
} from "../../redux/slices/auditSlice.js";

import {
    ActivityError,
    ActivityLoading,
    ActivityPagination,
    OutcomeBadge,
    activityDate
} from "../../components/activity/ActivityUI.jsx";

import "../../styles/activity.css";

// Role-based page titles.

const descriptions = {
    admin: [
        "Audit logs",
        "Review recorded system-wide activity and access outcomes."
    ],

    doctor: [
        "My activity",
        "Review actions recorded against your doctor account."
    ],

    patient: [
        "Medical report activity",
        "Review recorded activity associated with your patient account."
    ]
};

// Initial filters.

const emptyFilters = () => ({
    action: "",
    outcome: "",
    from: "",
    to: "",
    reportId: "",
    requestId: "",
    actorId: "",
    patientId: "",
    actorRole: ""
});

// Reusable select filter.

function FilterSelect({
    id,
    label,
    value,
    onChange,
    options
}) {
    return (
        <Form.Group controlId={id}>

            <Form.Label>{label}</Form.Label>

            <Form.Select
                value={value}
                onChange={(event) =>
                    onChange(event.target.value)
                }
            >

                <option value="">All</option>

                {options.map((item) => (

                    <option
                        key={item}
                        value={item}
                    >
                        {activityLabel(item)}
                    </option>

                ))}

            </Form.Select>

        </Form.Group>
    );
}

// Display audit metadata.

function AuditDetails({ log, admin }) {
    const fields = [
        ["Actor ID", log.actorId],
        ["Patient ID", log.patientId],
        ["Report ID", log.reportId],
        ["Request ID", log.requestId],
        ["Reason code", log.reasonCode],

        ...(admin
            ? [
                ["Target user ID", log.targetUserId],
                ["Event ID", log.eventId]
            ]
            : [])

    ].filter(
        ([, value]) =>
            value != null && value !== ""
    );

    if (!fields.length) {
        return (
            <span className="text-secondary small">
                —
            </span>
        );
    }

    return (
        <details className="activity-details">

            <summary>Details</summary>

            <dl>
                {fields.map(([label, value]) => (

                    <div key={label}>

                        <dt>{label}</dt>

                        <dd>
                            {label === "Reason code"
                                ? activityLabel(value)
                                : String(value)}
                        </dd>

                    </div>

                ))}
            </dl>

        </details>
    );
}

// Admin audit table.

function AuditTable({ items }) {
    return (
        <Table
            responsive
            hover
            className="activity-table align-middle mb-0"
        >

            <thead>

                <tr>
                    <th>Occurred at</th>
                    <th>Event</th>
                    <th>Outcome</th>
                    <th>Actor role</th>
                    <th>Record details</th>
                </tr>

            </thead>

            <tbody>

                {items.map((log) => (

                    <tr key={log._id}>

                        <td className="activity-time-cell">
                            {activityDate(log.createdAt)}
                        </td>

                        <td className="fw-semibold">
                            {activityLabel(log.action)}
                        </td>

                        <td>
                            <OutcomeBadge
                                outcome={log.outcome}
                            />
                        </td>

                        <td>
                            {activityLabel(log.actorRole)}
                        </td>

                        <td>
                            <AuditDetails
                                log={log}
                                admin
                            />
                        </td>

                    </tr>

                ))}

            </tbody>

        </Table>
    );
}

// Doctor and patient activity timeline.

function AuditTimeline({ items }) {
    return (
        <div className="activity-timeline">

            {items.map((log) => (

                <article
                    key={log._id}
                    className="activity-timeline-row"
                >

                    <div className="activity-event-icon">

                        <FaHistory aria-hidden="true" />

                    </div>

                    <div className="activity-event-copy">

                        <div className="d-flex align-items-center flex-wrap gap-2">

                            <h2>
                                {activityLabel(log.action)}
                            </h2>

                            <OutcomeBadge
                                outcome={log.outcome}
                            />

                        </div>

                        <div className="activity-time">

                            {activityDate(log.createdAt)}

                            {" · "}

                            {activityLabel(log.actorRole)}

                        </div>

                        <AuditDetails log={log} />

                    </div>

                </article>

            ))}

        </div>
    );
}

// Main audit page.

function AuditContent({ role }) {
    const dispatch = useDispatch();

    const state = useSelector(
        (state) => state.audit
    );

    const admin = role === "admin";

    const [draft, setDraft] = useState(emptyFilters);

    const [applied, setApplied] = useState({});

    const [filterError, setFilterError] = useState("");

    const [page, setPage] = useState(1);

    const [limit, setLimit] = useState(20);

    const [refreshKey, setRefreshKey] = useState(0);

    const params = useMemo(
        () => ({
            page,
            limit,
            ...applied
        }),
        [page, limit, applied]
    );

    const arg = useMemo(
        () => ({
            role,
            params
        }),
        [role, params]
    );

    const matching =
        state.queryKey === JSON.stringify(arg);

    const loading = !matching || state.loading;

    const items = matching ? state.items : [];

    const pagination =
        matching ? state.pagination : null;

    // Fetch audit logs.

    useEffect(() => {
        const task = dispatch(
            fetchAuditLogs(arg)
        );

        return () => task.abort();
    }, [dispatch, arg, refreshKey]);

    // Validate current page.

    useEffect(() => {
        if (
            pagination &&
            page > Math.max(1, pagination.totalPages)
        ) {
            setPage(
                Math.max(1, pagination.totalPages)
            );
        }
    }, [pagination, page]);

    // Handle filter changes.

    const change = (key, value) => {
        setDraft((previous) => ({
            ...previous,
            [key]: value
        }));
    };

    // Apply filters.

    function apply(event) {
        event.preventDefault();

        setFilterError("");

        if (
            draft.from &&
            draft.to &&
            draft.from > draft.to
        ) {
            setFilterError(
                "Start date cannot be after the end date."
            );

            return;
        }

        const allowed = [
            "action",
            "outcome",
            "from",
            "to",
            "reportId",
            "requestId",

            ...(admin
                ? [
                    "actorId",
                    "patientId",
                    "actorRole"
                ]
                : [])
        ];

        const filters = {};

        for (const key of allowed) {
            const value = draft[key].trim();

            if (!value) continue;

            if (
                key.endsWith("Id") &&
                !OBJECT_ID_PATTERN.test(value)
            ) {
                setFilterError(
                    activityLabel(
                        key.replace("Id", "_ID")
                    ) +
                    " must be a 24-character MongoDB ID."
                );

                return;
            }

            filters[key] = value;
        }

        setPage(1);

        setApplied(filters);
    }

    // Reset filters.

    function clearFilters() {
        setDraft(emptyFilters());

        setApplied({});

        setFilterError("");

        setPage(1);
    }

    return (
        <section className="activity-page">

            {/* Page header */}

            <div className="activity-heading">

                <div>

                    <h1>{descriptions[role][0]}</h1>

                    <p>{descriptions[role][1]}</p>

                </div>

                <Button
                    variant="outline-secondary"
                    onClick={() =>
                        setRefreshKey(
                            (number) => number + 1
                        )
                    }
                >

                    <FaSyncAlt className="me-2" />

                    Refresh

                </Button>

            </div>

            {/* Filter card */}

            <Card className="activity-panel mb-3">

                <Card.Body>

                    <Form onSubmit={apply}>

                        <div className="activity-audit-filters">

                            <FilterSelect
                                id="audit-action"
                                label="Event"
                                value={draft.action}
                                onChange={(value) =>
                                    change("action", value)
                                }
                                options={AUDIT_ACTIONS}
                            />

                            <FilterSelect
                                id="audit-outcome"
                                label="Outcome"
                                value={draft.outcome}
                                onChange={(value) =>
                                    change("outcome", value)
                                }
                                options={AUDIT_OUTCOMES}
                            />

                            <Form.Group controlId="audit-from">

                                <Form.Label>
                                    From (UTC)
                                </Form.Label>

                                <Form.Control
                                    type="date"
                                    value={draft.from}
                                    onChange={(event) =>
                                        change(
                                            "from",
                                            event.target.value
                                        )
                                    }
                                />

                            </Form.Group>

                            <Form.Group controlId="audit-to">

                                <Form.Label>
                                    To (UTC)
                                </Form.Label>

                                <Form.Control
                                    type="date"
                                    value={draft.to}
                                    onChange={(event) =>
                                        change(
                                            "to",
                                            event.target.value
                                        )
                                    }
                                />

                            </Form.Group>

                        </div>

                        {/* Advanced filters */}

                        <details className="activity-advanced">

                            <summary>

                                Filter by reference IDs

                                {admin
                                    ? " or actor role"
                                    : ""}

                            </summary>

                            <div className="activity-audit-filters mt-3">

                                {[
                                    ["reportId", "Report ID"],
                                    ["requestId", "Request ID"],

                                    ...(admin
                                        ? [
                                            ["actorId", "Actor ID"],
                                            ["patientId", "Patient ID"]
                                        ]
                                        : [])

                                ].map(([key, label]) => (

                                    <Form.Group
                                        key={key}
                                        controlId={"audit-" + key}
                                    >

                                        <Form.Label>
                                            {label}
                                        </Form.Label>

                                        <Form.Control
                                            value={draft[key]}
                                            maxLength={24}
                                            placeholder="24-character ID"
                                            onChange={(event) =>
                                                change(
                                                    key,
                                                    event.target.value
                                                )
                                            }
                                        />

                                    </Form.Group>

                                ))}

                                {admin && (

                                    <FilterSelect
                                        id="audit-actor-role"
                                        label="Actor role"
                                        value={draft.actorRole}
                                        onChange={(value) =>
                                            change(
                                                "actorRole",
                                                value
                                            )
                                        }
                                        options={AUDIT_ACTOR_ROLES}
                                    />

                                )}

                            </div>

                        </details>

                        {filterError && (

                            <div
                                className="text-danger small mt-2"
                                role="alert"
                            >
                                {filterError}
                            </div>

                        )}

                        <div className="d-flex flex-wrap gap-2 mt-3">

                            <Button
                                type="submit"
                                className="activity-primary"
                            >

                                <FaFilter className="me-2" />

                                Apply filters

                            </Button>

                            <Button
                                variant="outline-secondary"
                                onClick={clearFilters}
                            >
                                Clear
                            </Button>

                        </div>

                    </Form>

                </Card.Body>

            </Card>

            {/* Audit records */}

            <Card className="activity-panel">

                <Card.Body className="activity-panel-body">

                    {matching && state.error ? (

                        <ActivityError
                            error={state.error}
                            onRetry={() =>
                                setRefreshKey(
                                    (number) => number + 1
                                )
                            }
                        />

                    ) : loading ? (

                        <ActivityLoading />

                    ) : items.length === 0 ? (

                        <div className="activity-state text-secondary">

                            <FaHistory
                                size={24}
                                className="mb-2"
                            />

                            <div>
                                No recorded activity matches these filters.
                            </div>

                        </div>

                    ) : admin ? (

                        <AuditTable items={items} />

                    ) : (

                        <AuditTimeline items={items} />

                    )}

                    <ActivityPagination
                        page={page}
                        limit={limit}
                        pagination={pagination}
                        onPage={setPage}
                        disabled={loading}
                        onLimit={(number) => {
                            setLimit(number);
                            setPage(1);
                        }}
                    />

                    <p className="activity-disclaimer">

                        Outcome describes the recorded operation,
                        not whether consent was granted.
                        Activity history records past events;
                        it does not grant access to medical reports.
                        A recorded download means the server completed
                        its response, not that a recipient saved the file.

                    </p>

                </Card.Body>

            </Card>

        </section>
    );
}

// Role-aware page wrapper.

export default function AuditHistory({ role }) {
    const auth = useSelector(
        (state) => state.auth
    );

    const identity = activityIdentity(auth);

    if (
        !identity ||
        role !== auth.user.role ||
        !Object.hasOwn(descriptions, role)
    ) {
        return null;
    }

    return (
        <AuditContent
            key={identity}
            role={role}
        />
    );
}