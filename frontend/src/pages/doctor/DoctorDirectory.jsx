import {
    useEffect,
    useState
} from "react";

import {
    useDispatch,
    useSelector
} from "react-redux";

import {
    Stethoscope,
    Building2,
    GraduationCap,
    LoaderCircle,
    RefreshCw
} from "lucide-react";

import {
    fetchDoctorDirectory
} from "../../redux/slices/directorySlice.js";

import RelationshipPagination from "../../components/common/RelationshipPagination.jsx";

const DoctorDirectory = () => {
    const dispatch = useDispatch();

    const [page, setPage] = useState(1);

    const {
        items,
        loading,
        error,
        pagination
    } = useSelector(
        (state) => state.directory.doctorDirectory
    );

    const refresh = () => {
        dispatch(
            fetchDoctorDirectory({
                page,
                limit: 10
            })
        );
    };

    useEffect(() => {
        const request = dispatch(
            fetchDoctorDirectory({
                page,
                limit: 10
            })
        );

        return () => {
            request.abort();
        };

    }, [dispatch, page]);

    return (
        <section className="care-page">

            <div className="care-page-header">

                <div>
                    <h1>Doctor Directory</h1>

                    <p>
                        Browse active doctors registered
                        in the system.
                    </p>
                </div>

                <button
                    className="care-btn care-btn-outline"
                    onClick={refresh}
                    disabled={loading}
                >
                    <RefreshCw size={17} />
                    Refresh
                </button>

            </div>

            {loading ? (
                <div className="care-empty">
                    <LoaderCircle
                        className="care-spinner"
                        size={30}
                    />

                    <p>Loading doctors...</p>
                </div>

            ) : error ? (
                <div
                    className="care-alert care-alert-error"
                    role="alert"
                >
                    {error}
                </div>

            ) : items.length === 0 ? (
                <div className="care-empty">
                    <Stethoscope size={38} />
                    <p>No doctors available.</p>
                </div>

            ) : (
                <>
                    <div className="care-card-grid">

                        {items.map((doctor) => (
                            <article
                                className="care-card"
                                key={doctor._id}
                            >
                                <div className="care-person-header">

                                    <div className="care-avatar">
                                        <Stethoscope size={25} />
                                    </div>

                                    <div className="care-person-info">

                                        <h3>{doctor.name}</h3>

                                        <p>
                                            Doctor ID:
                                            {" "}
                                            {doctor.doctorId}
                                        </p>

                                    </div>

                                </div>

                                <div className="care-directory-details">

                                    <div>
                                        <Stethoscope size={17} />

                                        <span>
                                            {doctor.specialization ||
                                                "Specialization not provided"}
                                        </span>
                                    </div>

                                    <div>
                                        <Building2 size={17} />

                                        <span>
                                            {doctor.hospital ||
                                                "Hospital not provided"}
                                        </span>
                                    </div>

                                    <div>
                                        <GraduationCap size={17} />

                                        <span>
                                            {doctor.qualification ||
                                                "Qualification not provided"}
                                        </span>
                                    </div>

                                </div>

                            </article>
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

export default DoctorDirectory;