
import {
    BrowserRouter,
    Routes,
    Route,
    Navigate,
} from "react-router-dom";

import { AdminAuthProvider } from "./context/AdminAuthContext";

import AdminProtectedRoute from "./components/AdminProtectedRoute";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import Products from "./pages/Products";
import Orders from "./pages/Orders";
import Customers from "./pages/Customers";

import AdminLayout from "./layout/AdminLayout";

import { Toaster } from "react-hot-toast";
import Settings from "./pages/Settings";
import Coupons from "./pages/Coupon";
import Notifications from "./pages/Notifications";
import Returns from "./pages/Returns";

const ProtectedAdminLayout = () => (
    <AdminProtectedRoute>
        <AdminLayout />
    </AdminProtectedRoute>
);

const App = () => {
    return (
        <AdminAuthProvider>
            <BrowserRouter>
                <Toaster
                    position="top-right"
                    reverseOrder={false}
                />

                <Routes>

                    {/* Default URL */}
                    <Route
                        path="/"
                        element={<Navigate to="/admin/login" replace />}
                    />

                    {/* Admin Login */}
                    <Route
                        path="/admin/login"
                        element={<AdminLogin />}
                    />

                    {/* Protected Admin Routes */}
                    <Route
                        path="/admin"
                        element={<ProtectedAdminLayout />}
                    >
                        <Route
                            index
                            element={
                                <Navigate
                                    to="/admin/dashboard"
                                    replace
                                />
                            }
                        />

                        <Route
                            path="dashboard"
                            element={<AdminDashboard />}
                        />

                        <Route
                            path="products"
                            element={<Products />}
                        />

                        <Route
                            path="orders"
                            element={<Orders />}
                        />

                        {/* Customer Management */}
                        <Route
                            path="customers"
                            element={<Customers />}
                        />
                        
                        <Route
                            path="returns"
                            element= {<Returns />}
                        />

                        {/* Coupons Managment */}
                        <Route 
                            path="coupons"
                            element= {<Coupons />} 
                        />

                        {/* Setting  */}
                        <Route
                            path="settings"
                            element= {<Settings />} 
                        />

                        {/* Notifications */}
                        <Route
                            path = "notifications"
                            element={<Notifications />}
                        />

                    </Route>

                    {/* Unknown URLs */}
                    <Route
                        path="*"
                        element={
                            <Navigate
                                to="/admin/login"
                                replace
                            />
                        }
                    />

                </Routes>
            </BrowserRouter>
        </AdminAuthProvider>
    );
};

export default App;
