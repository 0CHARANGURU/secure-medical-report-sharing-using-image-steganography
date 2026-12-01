import { Spinner } from "react-bootstrap";

function Loader() {
  return (
    <div
      className="
                d-flex
                flex-column
                justify-content-center
                align-items-center
                min-vh-100
            "
    >
      <Spinner animation="border" variant="primary" role="status">
        <span className="visually-hidden">Loading</span>
      </Spinner>

      <p className="mt-3 text-muted">Please wait...</p>
    </div>
  );
}

export default Loader;
