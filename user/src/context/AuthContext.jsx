import { createContext, useContext, useEffect, useState } from "react";
import api from "../services/api";
import toast from "react-hot-toast";

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    // Check login status when app starts
    const refreshUser = async () => {
        try {
            const response = await api.get("/auth/me");

            if (response.data.success) {
                setUser(response.data.user);
            } else {
                setUser(null);
            }
        } catch {
            setUser(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        refreshUser();
    }, []);

    // Register user
    const register = async (formData) => {
        try {
            const response = await api.post("/auth/register", formData);

            toast.success(response.data.message || "Account created successfully!");
            return response.data;
        } catch (error) {
            toast.error(
                error.response?.data?.message || "Registration failed"
            );
            throw error;
        }
    };

    // Login user
    const login = async (credentials) => {
        try {
            const response = await api.post("/auth/login", credentials);

            setUser(response.data.user);
            toast.success(response.data.message || "Welcome back!");

            return response.data;
        } catch (error) {
            toast.error(error.response?.data?.message || "Login failed");
            throw error;
        }
    };

    // Logout user
    const logout = async () => {
        try {
            await api.post("/auth/logout");
        } catch (error) {
            console.error("Logout error:", error);
        } finally {
            setUser(null);
            toast.success("Logged out successfully");
        }
    };

    const value = {
        user,
        loading,
        isAuthenticated: Boolean(user),
        register,
        login,
        logout,
        refreshUser,
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// Custom hook
export const useAuth = () => {
    const context = useContext(AuthContext);

    if (!context) {
        throw new Error("useAuth must be used inside AuthProvider");
    }

    return context;
};
