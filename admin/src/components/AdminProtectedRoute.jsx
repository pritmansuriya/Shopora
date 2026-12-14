import {Navigate} from "react-router-dom"

import { useAdminAuth } from "../context/AdminAuthContext"
import Loader from "./common/Loader"

const AdminProtectedRoute = ({children}) => {
    const {admin, loading} = useAdminAuth();

    if(loading) {
        return <Loader text="Checking admin authentication..." />;
    }

    if (!admin || admin.role !== "admin") {
        return <Navigate to="/admin/login" replace />;
    }

    return children;
};

export default AdminProtectedRoute;