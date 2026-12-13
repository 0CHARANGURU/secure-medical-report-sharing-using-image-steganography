
import {
  useEffect,
  useState,
} from "react";

import {
  Button,
  Card,
  Form,
} from "react-bootstrap";

import {
  useDispatch,
  useSelector,
} from "react-redux";

import { Link } from "react-router-dom";

import {
  FaPlus,
  FaSyncAlt,
} from "react-icons/fa";

import {
  fetchDoctorReports,
} from "../../../redux/slices/reportSlice.js";

import ReportTable from "../../../components/reports/ReportTable.jsx";

import ReportPagination from "../../../components/reports/ReportPagination.jsx";

import {
  loadApprovedReportPatients,
} from "../../../utils/reportPatientAdapter.js";

const MyReports = () => {
  const dispatch = useDispatch();

  const {
    reports,
    pagination,
    loading,
    error,
  } = useSelector(
    (state) => state.reports.doctorReports
  );

  const [page, setPage] = useState(1);

  const [limit, setLimit] = useState(10);

  const [patientId, setPatientId] =
    useState("");

  const [patients, setPatients] =
    useState([]);

  const [patientFilterError, setPatientFilterError] =
    useState("");

  const [refreshKey, setRefreshKey] =
    useState(0);

  // ========================================
  // LOAD APPROVED PATIENTS FOR FILTERING
  // ========================================

  useEffect(() => {
    let active = true;

    loadApprovedReportPatients()
      .then((result) => {
        if (active) {
          setPatients(result);
        }
      })
      .catch(() => {
        if (active) {
          setPatientFilterError(
            "Patient filter is unavailable. Your report list can still be accessed."
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  // ========================================
  // LOAD DOCTOR REPORTS
  // ========================================

  useEffect(() => {
    const request = dispatch(
      fetchDoctorReports({
        page,

        limit,

        ...(patientId
          ? { patientId }
          : {}),
      })
    );

    return () => {
      request.abort();
    };
  }, [
    dispatch,
    page,
    limit,
    patientId,
    refreshKey,
  ]);

  const patientNames = Object.fromEntries(
    patients.map((patient) => [
      patient.id,

      patient.patientCode
        ? `${patient.name} (${patient.patientCode})`
        : patient.name,
    ])
  );

  const refresh = () => {
    setRefreshKey((value) => value + 1);
  };

  return (
    <section className="report-page">
      <div className="report-page-header">
        <div>
          <h2>My Reports</h2>

          <p className="text-muted">
            Manage medical reports uploaded
            by you.
          </p>
        </div>

        <Button
          as={Link}
          to="/doctor/reports/upload"
          className="report-primary-button"
        >
          <FaPlus className="me-2" />

          Upload Report
        </Button>
      </div>

      <Card className="report-card">
        <Card.Body>
          <div className="report-toolbar">
            <Form.Group>
              <Form.Label
                htmlFor="report-patient-filter"
                className="small"
              >
                Filter by patient
              </Form.Label>

              <Form.Select
                id="report-patient-filter"
                value={patientId}
                onChange={(event) => {
                  setPatientId(
                    event.target.value
                  );

                  setPage(1);
                }}
                disabled={
                  !!patientFilterError
                }
              >
                <option value="">
                  All Patients
                </option>

                {patients.map((patient) => (
                  <option
                    key={patient.id}
                    value={patient.id}
                  >
                    {patient.name}

                    {patient.patientCode
                      ? ` — ${patient.patientCode}`
                      : ""}
                  </option>
                ))}
              </Form.Select>
            </Form.Group>

            <Button
              variant="outline-secondary"
              onClick={refresh}
              disabled={loading}
            >
              <FaSyncAlt className="me-2" />

              Refresh
            </Button>
          </div>

          {patientFilterError && (
            <p className="small text-warning">
              {patientFilterError}
            </p>
          )}

          <ReportTable
            reports={reports}
            loading={loading}
            error={error}
            onRetry={refresh}
            role="doctor"
            patientNames={patientNames}
            detailsBasePath="/doctor/reports"
          />

          {!error && !loading && (
            <ReportPagination
              pagination={pagination}
              onPageChange={setPage}
              onLimitChange={(value) => {
                setLimit(value);

                setPage(1);
              }}
            />
          )}
        </Card.Body>
      </Card>
    </section>
  );
};

export default MyReports;
