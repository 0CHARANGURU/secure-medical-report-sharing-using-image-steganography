import {
    useEffect,
    useState
} from "react";

import {
    Dropdown,
    Badge,
    Spinner
} from "react-bootstrap";

import {
    Link
} from "react-router-dom";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    FaBell
} from "react-icons/fa";

import {
    activityIdentity
} from "../../constants/activityConstants.js";

import {
    fetchNotificationUnreadCount
} from "../../redux/slices/notificationSlice.js";

import {
    listNotificationsAPI
} from "../../services/notificationService.js";

import {
    activityDate
} from "./ActivityUI.jsx";

import "../../styles/activity.css";

function BellContent({ role, variant }) {
    const dispatch = useDispatch();

    const count = useSelector(
        (state) => state.notifications.count
    );

    const revision = useSelector(
        (state) => state.notifications.revision
    );

    const [open, setOpen] = useState(false);

    const [preview, setPreview] = useState({
        items: [],
        loading: false,
        error: null
    });

    // Refresh unread count.

    useEffect(() => {
        let task;

        const refresh = () => {
            task?.abort();

            task = dispatch(
                fetchNotificationUnreadCount()
            );
        };

        refresh();

        const timer = window.setInterval(() => {
            if (document.visibilityState === "visible") {
                refresh();
            }
        }, 30000);

        window.addEventListener("focus", refresh);

        return () => {
            window.clearInterval(timer);

            window.removeEventListener(
                "focus",
                refresh
            );

            task?.abort();
        };
    }, [dispatch, revision]);

    // Retrieve recent notifications when opened.

    useEffect(() => {
        if (!open) return;

        const controller = new AbortController();

        let active = true;

        listNotificationsAPI(
            {
                page: 1,
                limit: 5
            },
            controller.signal
        )
            .then((data) => {
                if (active) {
                    setPreview({
                        items: data.notifications,
                        loading: false,
                        error: null
                    });
                }
            })
            .catch((error) => {
                if (active) {
                    setPreview({
                        items: [],
                        loading: false,

                        error:
                            error?.response?.data?.message ||
                            "Recent notifications unavailable"
                    });
                }
            });

        return () => {
            active = false;

            controller.abort();
        };
    }, [open, revision]);

    const countText =
        count.data == null || count.error
            ? null
            : count.data;

    const center = "/" + role + "/notifications";

    return (
        <Dropdown
            align="end"
            show={open}
            className="activity-bell"
            onToggle={(next) => {
                if (next) {
                    setPreview({
                        items: [],
                        loading: true,
                        error: null
                    });
                }

                setOpen(next);
            }}
        >

            <Dropdown.Toggle
                variant={variant}
                size="sm"
                className="activity-bell-button"
                title="General notifications"
                aria-label={
                    countText == null
                        ? "General notifications"
                        : "General notifications, " +
                          countText +
                          " unread"
                }
            >

                <FaBell aria-hidden="true" />

                {countText > 0 && (
                    <Badge
                        bg="danger"
                        pill
                        className="activity-bell-count"
                        aria-hidden="true"
                    >
                        {countText > 99
                            ? "99+"
                            : countText}
                    </Badge>
                )}

            </Dropdown.Toggle>

            <Dropdown.Menu className="activity-bell-menu p-0">

                <div className="activity-bell-heading">

                    <strong>Notifications</strong>

                    <span className="small text-secondary">
                        {countText == null
                            ? "Count unavailable"
                            : countText + " unread"}
                    </span>

                </div>

                {preview.loading ? (

                    <div
                        className="p-3 small"
                        role="status"
                    >
                        <Spinner
                            size="sm"
                            className="me-2"
                        />
                        Loading...
                    </div>

                ) : preview.error ? (

                    <div className="p-3 small text-danger">
                        {preview.error}
                    </div>

                ) : preview.items.length ? (

                    preview.items.map((item) => (

                        <Dropdown.Item
                            key={item._id}
                            as={Link}
                            to={
                                center +
                                "?focus=" +
                                encodeURIComponent(item._id)
                            }
                            onClick={() => setOpen(false)}
                            className={
                                item.isRead
                                    ? "activity-preview-row"
                                    : "activity-preview-row activity-unread"
                            }
                        >

                            <div className="fw-semibold">

                                {item.title}

                                {!item.isRead && (
                                    <span className="activity-dot ms-2" />
                                )}

                            </div>

                            <div className="small text-secondary">
                                {item.message}
                            </div>

                            <div className="activity-time">
                                {activityDate(item.createdAt)}
                            </div>

                        </Dropdown.Item>

                    ))

                ) : (

                    <div className="p-3 text-secondary small">
                        No notifications yet.
                    </div>

                )}

                <Dropdown.Item
                    as={Link}
                    to={center}
                    onClick={() => setOpen(false)}
                    className="text-center py-3 activity-view-all"
                >
                    View all notifications
                </Dropdown.Item>

            </Dropdown.Menu>

        </Dropdown>
    );
}

export default function NotificationBell({
    variant = "outline-secondary"
}) {
    const auth = useSelector(
        (state) => state.auth
    );

    const identity = activityIdentity(auth);

    if (!identity) return null;

    return (
        <BellContent
            key={identity}
            role={auth.user.role}
            variant={variant}
        />
    );
}