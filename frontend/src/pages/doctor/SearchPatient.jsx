import {
    useEffect,
    useState
} from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    Search,
    LoaderCircle
} from "lucide-react";

import { toast } from "react-toastify";

import {
    searchPatient,
    clearPatientSearch,
    updatePatientRelationship
} from "../../redux/slices/directorySlice.js";

import {
    sendRelationshipRequest
} from "../../redux/slices/relationshipSlice.js";

import PatientSearchCard from "../../components/doctor/patientSearchCard.jsx";

const SearchPatient = () => {
    const dispatch = useDispatch();

    const [patientCode, setPatientCode] = useState("");

    const {
        patient,
        loading,
        error
    } = useSelector(
        (state) => state.directory.patientSearch
    );

    const { actionLoading } = useSelector(
        (state) => state.relationships
    );

    useEffect(() => {
        return () => {
            dispatch(clearPatientSearch());
        };
    }, [dispatch]);

    const handleSearch = async (event) => {
        event.preventDefault();

        if (loading || actionLoading) {
            return;
        }

        const code = patientCode.trim();

        if (!code) {
            toast.warning("Please enter the patient ID");
            return;
        }

        try {
            await dispatch(
                searchPatient(code)
            ).unwrap();

        } catch (error) {
            // The Redux error is displayed in the page.
            // Avoid duplicate error toast notifications.
        }
    };

    const handleSendRequest = async (data) => {
        try {
            const response = await dispatch(
                sendRelationshipRequest(data)
            ).unwrap();

            dispatch(
                updatePatientRelationship({
                    patientId: data.patientId,

                    relationship: {
                        id: response.data._id,

                        status: response.data.status,

                        requestVersion:
                            response.data.requestVersion
                    }
                })
            );

            toast.success(response.message);

            return true;

        } catch (error) {
            toast.error(
                typeof error === "string"
                    ? error
                    : "Unable to send relationship request"
            );

            // Refresh the current patient state if a
            // relationship changed on the server.
            if (patient?.patientId) {
                dispatch(
                    searchPatient(patient.patientId)
                );
            }

            return false;
        }
    };

    return (
        <section className="care-page">

            <div className="care-page-header">
                <div>
                    <h1>Search Patient</h1>

                    <p>
                        Find a patient using their unique
                        patient identifier.
                    </p>
                </div>
            </div>

            <div className="care-card">

                <form
                    className="care-form"
                    onSubmit={handleSearch}
                >
                    <label htmlFor="patient-code">
                        Patient ID
                    </label>

                    <div className="care-search-row">

                        <input
                            id="patient-code"
                            type="text"
                            placeholder="Enter patient ID"
                            value={patientCode}
                            maxLength={100}
                            autoComplete="off"
                            disabled={
                                loading || actionLoading
                            }
                            onChange={(event) => {
                                setPatientCode(
                                    event.target.value
                                );

                                dispatch(
                                    clearPatientSearch()
                                );
                            }}
                        />

                        <button
                            type="submit"
                            className="care-btn care-btn-primary"
                            disabled={
                                loading ||
                                actionLoading ||
                                !patientCode.trim()
                            }
                        >
                            {loading ? (
                                <LoaderCircle
                                    size={18}
                                    className="care-spinner"
                                />
                            ) : (
                                <Search size={18} />
                            )}

                            Search
                        </button>

                    </div>

                    <small className="care-muted">
                        Enter the exact permanent patient ID.
                    </small>

                </form>

            </div>

            {error && (
                <div
                    className="care-alert care-alert-error"
                    role="alert"
                >
                    {error}
                </div>
            )}

            {!loading && patient && (
                <PatientSearchCard
                    key={patient._id}
                    patient={patient}
                    onSendRequest={handleSendRequest}
                    loading={actionLoading}
                />
            )}

            {!patient && !loading && !error && (
                <div className="care-empty">
                    <Search size={35} />

                    <p>
                        Search for a patient to establish
                        a care relationship.
                    </p>
                </div>
            )}

        </section>
    );
};

export default SearchPatient;