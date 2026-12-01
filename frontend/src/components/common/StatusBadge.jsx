import { Badge } from "react-bootstrap";

function StatusBadge({ isActive }) {

    return (

        <Badge
            bg={isActive ? "success" : "danger"}
            pill
        >

            {isActive ? "Active" : "Inactive"}

        </Badge>

    );

}

export default StatusBadge;