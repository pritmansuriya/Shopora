import { createContext, useContext, useEffect, useState } from "react";

import API from "../services/api";

const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({children}) => {
    const [admin, setAdmin] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const checkAdmin = async () => {
            const hasAdminSession = localStorage.getItem("shopora_admin_session") === "true";

            if (!hasAdminSession) {
                setAdmin(null);
                setLoading(false);
                return;
            }

            try {
                const response = await API.get("/admin/auth/me");

                setAdmin(response.data.admin);
            }
            catch (error) {
                localStorage.removeItem("shopora_admin_session");
                setAdmin(null);
            }
            finally {
                setLoading(false);
            }
        };

        checkAdmin();
    }, []);


    const login = async (formData) => {
        const response = await API.post(
            "/admin/auth/login",
            formData
        );

        localStorage.setItem("shopora_admin_session", "true");
        setAdmin(response.data.admin);

        return response.data;
    };

    const logout = async () => {
        try {
            await API.post("/admin/auth/logout");
        }
        finally {
            localStorage.removeItem("shopora_admin_session");
            setAdmin(null);
        }
    };

    const value = {
        admin,
        loading,
        login,
        logout,
        isAuthenticated: Boolean(admin),
    };

    return (
        <AdminAuthContext.Provider value={value}>
            {children}
        </AdminAuthContext.Provider>
    );
};

export const useAdminAuth = () => {
    const context = useContext(AdminAuthContext);

    if(!context) {
        throw new Error (
            "useAdminAuth must be used inside AdminAuthProvider"
        );
    }

    return context;
};