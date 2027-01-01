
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
import Settings from "./pages/Settings";
import Coupons from "./pages/Coupon";
import Notifications from "./pages/Notifications";
import Returns from "./pages/Returns";
import WalletManagement from "./pages/walletManagement";
import MembershipManagement from "./pages/MembershipManagment";
import MembershipCustomers from "./pages/MembershipCustomers";

import AdminLayout from "./layout/AdminLayout";

import { Toaster } from "react-hot-toast";
import AIManagment from "./pages/AIManagment";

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

                        {/* Dashboard */}
                        <Route
                            path="dashboard"
                            element={<AdminDashboard />}
                        />

                        {/* Products */}
                        <Route
                            path="products"
                            element={<Products />}
                        />

                        {/* Orders */}
                        <Route
                            path="orders"
                            element={<Orders />}
                        />

                        {/* Customer Management */}
                        <Route
                            path="customers"
                            element={<Customers />}
                        />

                        {/* Returns */}
                        <Route
                            path="returns"
                            element={<Returns />}
                        />

                        {/* Coupons */}
                        <Route
                            path="coupons"
                            element={<Coupons />}
                        />

                        {/* Wallet Management */}
                        <Route
                            path="wallet"
                            element={<WalletManagement />}
                        />

                        {/* Membership Managment */}
                        <Route
                            path= "membership"
                            element = {<MembershipManagement />}
                        />

                        <Route 
                            path="membership/customers"
                            element={<MembershipCustomers />} 
                        />

                        {/* AI Shopping Assistant Managment  */}
                        <Route
                            path="ai-management"
                            element={<AIManagment />}
                        />

                        {/* Settings */}
                        <Route
                            path="settings"
                            element={<Settings />}
                        />

                        {/* Notifications */}
                        <Route
                            path="notifications"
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
