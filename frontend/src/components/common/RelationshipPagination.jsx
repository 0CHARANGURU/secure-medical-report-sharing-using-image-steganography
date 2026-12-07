import {
    ChevronLeft,
    ChevronRight
} from "lucide-react";

const RelationshipPagination = ({
    pagination,
    onPageChange,
    disabled = false
}) => {
    const {
        page = 1,
        total = 0,
        totalPages = 0
    } = pagination || {};

    if (totalPages <= 1) {
        return null;
    }

    return (
        <div className="care-pagination">

            <span>
                Total records: {total}
            </span>

            <div className="care-pagination-controls">

                <button
                    type="button"
                    className="care-btn care-btn-outline"
                    disabled={disabled || page <= 1}
                    onClick={() => onPageChange(page - 1)}
                >
                    <ChevronLeft size={16} />
                    Previous
                </button>

                <span>
                    Page {page} of {totalPages}
                </span>

                <button
                    type="button"
                    className="care-btn care-btn-outline"
                    disabled={
                        disabled ||
                        page >= totalPages
                    }
                    onClick={() => onPageChange(page + 1)}
                >
                    Next
                    <ChevronRight size={16} />
                </button>

            </div>

        </div>
    );
};

export default RelationshipPagination;