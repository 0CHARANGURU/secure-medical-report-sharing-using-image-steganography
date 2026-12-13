
import { Badge } from "react-bootstrap";

const statusConfig = {
  active: {
    bg: "success",
    label: "Available",
  },

  processing: {
    bg: "warning",
    label: "Processing",
    text: "dark",
  },

  failed: {
    bg: "danger",
    label: "Failed",
  },
};

const ReportStatusBadge = ({ status }) => {
  const config = statusConfig[status] || {
    bg: "secondary",
    label: "Unknown",
  };

  return (
    <Badge
      bg={config.bg}
      text={config.text}
      pill
    >
      {config.label}
    </Badge>
  );
};

export default ReportStatusBadge;
