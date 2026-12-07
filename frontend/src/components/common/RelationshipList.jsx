import {
    useEffect,
    useState
} from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    LoaderCircle,
    Users,
    RefreshCw
} from "lucide-react";

import RelationshipPagination from "./RelationshipPagination.jsx";

const RelationshipList = ({
    title,
    description,
    stateKey,
    fetchAction,
    renderItem,
    showFilter = false,
    initialStatus = "",
    emptyMessage = "No relationships found."
}) => {
    const dispatch = useDispatch();

    const {
        items,
        loading,
        error,
        pagination
    } = useSelector(
        (state) => state.relationships[stateKey]
    );

    const [page, setPage] = useState(1);

    const [status, setStatus] = useState(
        initialStatus
    );

    const getParams = () => ({
        page,
        limit: 10,

        ...(showFilter && status
            ? { status }
            : {})
    });

    const refresh = () => {
        return dispatch(
            fetchAction(getParams())
        );
    };

    useEffect(() => {
        const request = dispatch(
            fetchAction({
                page,
                limit: 10,

                ...(showFilter && status
                    ? { status }
                    : {})
            })
        );

        return () => {
            request.abort();
        };

    }, [
        dispatch,
        fetchAction,
        page,
        status,
        showFilter
    ]);

    // Move back if an action empties the current page.
    useEffect(() => {
        if (
            !loading &&
            !error &&
            pagination.page === page &&
            page > Math.max(1, pagination.totalPages)
        ) {
            setPage(
                Math.max(1, pagination.totalPages)
            );
        }

    }, [loading, error, pagination, page]);

    return (
        <section className="care-page">

            <div className="care-page-header">
                <div>
                    <h1>{title}</h1>
                    <p>{description}</p>
                </div>

                <button
                    className="care-btn care-btn-outline"
                    onClick={refresh}
                    disabled={loading}
                >
                    <RefreshCw size={16} />
                    Refresh
                </button>
            </div>

            {showFilter && (
                <div className="care-filter-bar">

                    <label htmlFor="relationship-filter">
                        Filter by status
                    </label>

                    <select
                        id="relationship-filter"
                        value={status}
                        onChange={(event) => {
                            setStatus(event.target.value);
                            setPage(1);
                        }}
                    >
                        <option value="">All Statuses</option>
                        <option value="pending">Pending</option>
                        <option value="approved">Approved</option>
                        <option value="rejected">Rejected</option>
                        <option value="revoked">Revoked</option>
                    </select>

                </div>
            )}

            {loading ? (
                <div className="care-empty">
                    <LoaderCircle
                        className="care-spinner"
                        size={30}
                    />
                    <p>Loading relationships...</p>
                </div>

            ) : error ? (
                <div
                    className="care-alert care-alert-error"
                    role="alert"
                >
                    <p>{error}</p>

                    <button
                        className="care-btn care-btn-outline"
                        onClick={refresh}
                    >
                        Try Again
                    </button>
                </div>

            ) : items.length === 0 ? (
                <div className="care-empty">
                    <Users size={36} />
                    <p>{emptyMessage}</p>
                </div>

            ) : (
                <>
                    <div className="care-card-grid">

                        {items.map((item) => (
                            <div key={item._id}>
                                {renderItem(item, refresh)}
                            </div>
                        ))}

                    </div>

                    <RelationshipPagination
                        pagination={pagination}
                        onPageChange={setPage}
                        disabled={loading}
                    />
                </>
            )}

        </section>
    );
};

export default RelationshipList;