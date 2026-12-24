import {
    useEffect,
    useMemo,
    useRef,
    useState
} from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    useSearchParams
} from "react-router-dom";

import {
    Badge,
    Button,
    Card,
    Form
} from "react-bootstrap";

import {
    FaBell,
    FaCheck,
    FaSyncAlt
} from "react-icons/fa";

import {
    fetchNotifications,
    updateNotificationRead,
    refreshNotificationData
} from "../../redux/slices/notificationSlice.js";

import {
    NOTIFICATION_TYPES,
    activityIdentity,
    activityLabel
} from "../../constants/activityConstants.js";

import {
    ActivityError,
    ActivityLoading,
    ActivityPagination,
    activityDate
} from "../../components/activity/ActivityUI.jsx";

import "../../styles/activity.css";

function NotificationList() {
    const dispatch = useDispatch();

    const {
        list,
        count,
        mutation,
        revision
    } = useSelector(
        (state) => state.notifications
    );

    const [searchParams] = useSearchParams();

    const focusId = searchParams.get("focus");

    const [page, setPage] = useState(1);

    const [limit, setLimit] = useState(20);

    const [readFilter, setReadFilter] = useState("");

    const [type, setType] = useState("");

    const [refreshKey, setRefreshKey] = useState(0);

    const mutationTask = useRef(null);

    // Prepare query filters.

    const params = useMemo(() => ({
        page,
        limit,

        ...(readFilter
            ? { unread: readFilter }
            : {}),

        ...(type
            ? { type }
            : {})
    }), [page, limit, readFilter, type]);

    const queryKey = JSON.stringify(params);

    const matching = list.queryKey === queryKey;

    const loading = !matching || list.loading;

    const items = matching ? list.items : [];

    const pagination =
        matching ? list.pagination : null;

    // Retrieve notifications.

    useEffect(() => {
        const task = dispatch(
            fetchNotifications(params)
        );

        return () => task.abort();
    }, [dispatch, params, revision, refreshKey]);

    // Reset the filters when a recent notification is selected.

    useEffect(() => {
        if (focusId) {
            setPage(1);
            setReadFilter("");
            setType("");
        }
    }, [focusId]);

    // Handle pages that become empty after marking as read.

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

    // Cancel pending mutations when leaving this page.

    useEffect(() => {
        return () => mutationTask.current?.abort();
    }, []);

    // Mark one or all as read.

    function markRead(id, all = false) {
        if (mutation.loading) return;

        mutationTask.current = dispatch(
            updateNotificationRead({
                id,
                all
            })
        );
    }

    return (
        <section className="activity-page">

            {/* Page header */}

            <div className="activity-heading">

                <div>
                    <h1>Notifications</h1>

                    <p>
                        Updates about your account,
                        relationships and report sharing.
                    </p>
                </div>

                <div className="d-flex flex-wrap gap-2">

                    <Button
                        variant="outline-secondary"
                        disabled={mutation.loading}
                        onClick={() =>
                            dispatch(refreshNotificationData())
                        }
                    >
                        <FaSyncAlt className="me-2" />

                        Refresh
                    </Button>

                    <Button
                        className="activity-primary"
                        onClick={() => markRead(null, true)}
                        disabled={
                            mutation.loading ||
                            (
                                count.data === 0 &&
                                !count.error
                            )
                        }
                    >
                        <FaCheck className="me-2" />

                        {mutation.loading &&
                        mutation.target === "all"
                            ? "Marking..."
                            : "Mark all as read"}
                    </Button>

                </div>

            </div>

            <Card className="activity-panel">

                <Card.Body className="activity-panel-body">

                    {/* Filters */}

                    <div className="activity-filter-bar">

                        <Form.Group controlId="notification-unread">

                            <Form.Label>Status</Form.Label>

                            <Form.Select
                                value={readFilter}
                                onChange={(event) => {
                                    setReadFilter(
                                        event.target.value
                                    );

                                    setPage(1);
                                }}
                            >
                                <option value="">
                                    All notifications
                                </option>

                                <option value="true">
                                    Unread
                                </option>

                                <option value="false">
                                    Read
                                </option>

                            </Form.Select>

                        </Form.Group>

                        <Form.Group controlId="notification-type">

                            <Form.Label>
                                Notification type
                            </Form.Label>

                            <Form.Select
                                value={type}
                                onChange={(event) => {
                                    setType(event.target.value);
                                    setPage(1);
                                }}
                            >

                                <option value="">
                                    All types
                                </option>

                                {NOTIFICATION_TYPES.map(
                                    (value) => (
                                        <option
                                            key={value}
                                            value={value}
                                        >
                                            {activityLabel(value)}
                                        </option>
                                    )
                                )}

                            </Form.Select>

                        </Form.Group>

                        <div className="activity-count-summary">

                            <span className="small text-secondary">
                                Unread in your account
                            </span>

                            <strong>
                                {count.error ||
                                count.data == null
                                    ? "—"
                                    : count.data}
                            </strong>

                        </div>

                    </div>

                    {/* Mutation errors */}

                    {mutation.error && (
                        <ActivityError
                            error={mutation.error}
                        />
                    )}

                    {/* Notification list */}

                    {matching && list.error ? (

                        <ActivityError
                            error={list.error}
                            onRetry={() =>
                                setRefreshKey(
                                    (number) => number + 1
                                )
                            }
                        />

                    ) : loading ? (

                        <ActivityLoading
                            label="Loading notifications..."
                        />

                    ) : items.length === 0 ? (

                        <div className="activity-state text-secondary">

                            <FaBell
                                size={25}
                                className="mb-2"
                            />

                            <div>
                                No notifications match this view.
                            </div>

                        </div>

                    ) : (

                        <div className="activity-notification-list">

                            {items.map((item) => (

                                <article
                                    key={item._id}
                                    className={
                                        "activity-notification " +
                                        (
                                            !item.isRead
                                                ? "activity-unread "
                                                : ""
                                        ) +
                                        (
                                            focusId === item._id
                                                ? "activity-highlight"
                                                : ""
                                        )
                                    }
                                >

                                    <div className="activity-event-icon">

                                        <FaBell aria-hidden="true" />

                                    </div>

                                    <div className="activity-event-copy">

                                        <div className="d-flex gap-2 flex-wrap align-items-center">

                                            <h2>{item.title}</h2>

                                            {!item.isRead && (
                                                <Badge bg="primary">
                                                    Unread
                                                </Badge>
                                            )}

                                        </div>

                                        <p>{item.message}</p>

                                        <div className="activity-time">

                                            {activityDate(
                                                item.createdAt
                                            )}

                                            {item.readAt && (
                                                <span>
                                                    {" · Read "}
                                                    {activityDate(
                                                        item.readAt
                                                    )}
                                                </span>
                                            )}

                                        </div>

                                    </div>

                                    {!item.isRead && (

                                        <Button
                                            variant="outline-secondary"
                                            size="sm"
                                            className="activity-mark-button"
                                            disabled={mutation.loading}
                                            onClick={() =>
                                                markRead(item._id)
                                            }
                                        >

                                            <FaCheck className="me-1" />

                                            {mutation.loading &&
                                            mutation.target === item._id
                                                ? "Marking..."
                                                : "Mark as read"}

                                        </Button>

                                    )}

                                </article>

                            ))}

                        </div>

                    )}

                    {/* Pagination */}

                    <ActivityPagination
                        page={page}
                        limit={limit}
                        pagination={pagination}
                        onPage={setPage}
                        disabled={
                            loading || mutation.loading
                        }
                        onLimit={(number) => {
                            setLimit(number);
                            setPage(1);
                        }}
                    />

                </Card.Body>

            </Card>

        </section>
    );
}

export default function NotificationCenter() {
    const identity = useSelector(
        (state) => activityIdentity(state.auth)
    );

    if (!identity) return null;

    return (
        <NotificationList key={identity} />
    );
}