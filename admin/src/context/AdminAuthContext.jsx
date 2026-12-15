
import {
    createContext,
    useContext,
    useEffect,
    useState,
} from "react";

import API from "../services/api";

const AdminAuthContext = createContext(null);

export const AdminAuthProvider = ({ children }) => {
    const [admin, setAdmin] = useState(null);
    const [loading, setLoading] = useState(true);

    // =====================================
    // CHECK ADMIN SESSION
    // =====================================

    useEffect(() => {
        const checkAdmin = async () => {
            try {
                const response = await API.get("/admin/auth/me");

                if (response.data?.success && response.data?.admin) {
                    setAdmin(response.data.admin);
                } else {
                    setAdmin(null);
                }
            } catch (error) {
                if (error.response?.status !== 401) {
                    console.error(
                        "Admin session check failed:",
                        error.response?.data || error.message
                    );
                }

                setAdmin(null);
            } finally {
                setLoading(false);
            }
        };

        checkAdmin();
    }, []);

    // =====================================
    // ADMIN LOGIN
    // =====================================

    const login = async (formData) => {
        try {
            const response = await API.post(
                "/admin/auth/login",
                formData
            );

            if (!response.data?.admin) {
                throw new Error("Admin details not received from server");
            }

            setAdmin(response.data.admin);

            return response.data;
        } catch (error) {
            console.error(
                "Admin login failed:",
                error.response?.data || error.message
            );

            throw error;
        }
    };

    // =====================================
    // ADMIN LOGOUT
    // =====================================

    const logout = async () => {
        try {
            await API.post("/admin/auth/logout");
        } catch (error) {
            console.error(
                "Admin logout failed:",
                error.response?.data || error.message
            );
        } finally {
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

// =====================================
// CUSTOM HOOK
// =====================================

export const useAdminAuth = () => {
    const context = useContext(AdminAuthContext);

    if (!context) {
        throw new Error(
            "useAdminAuth must be used inside AdminAuthProvider"
        );
    }

    return context;
};
