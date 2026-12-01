const getDashboardRoute = (role) => {

    switch (role) {

        case "admin":
            return "/admin/dashboard";

        case "doctor":
            return "/doctor/dashboard";

        case "patient":
            return "/patient/dashboard";

        default:
            return "/unauthorized";

    }

};

export default getDashboardRoute;