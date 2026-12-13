
import {
  Button,
  Form,
} from "react-bootstrap";

const ReportPagination = ({
  pagination,
  onPageChange,
  onLimitChange,
  disabled = false,
}) => {
  if (!pagination) return null;

  const {
    page = 1,
    limit = 10,
    total = 0,
    totalPages = 0,
    hasNextPage,
    hasPreviousPage,
  } = pagination;

  return (
    <div className="report-pagination">
      <div className="text-muted small">
        {total} report(s) · Page {page} of{" "}
        {Math.max(totalPages, 1)}
      </div>

      <div className="d-flex gap-2 align-items-center">
        <Form.Select
          size="sm"
          aria-label="Reports per page"
          value={limit}
          disabled={disabled}
          onChange={(event) =>
            onLimitChange?.(
              Number(event.target.value)
            )
          }
          style={{ width: 95 }}
        >
          {[5, 10, 20, 50].map((value) => (
            <option key={value} value={value}>
              {value} / page
            </option>
          ))}
        </Form.Select>

        <Button
          size="sm"
          variant="outline-secondary"
          disabled={
            disabled || !hasPreviousPage
          }
          onClick={() =>
            onPageChange(page - 1)
          }
        >
          Previous
        </Button>

        <Button
          size="sm"
          variant="outline-primary"
          disabled={
            disabled || !hasNextPage
          }
          onClick={() =>
            onPageChange(page + 1)
          }
        >
          Next
        </Button>
      </div>
    </div>
  );
};

export default ReportPagination;
