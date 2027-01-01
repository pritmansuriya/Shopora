
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import { ThemeProvider } from "./context/ThemeContext";

import UserLayout from "./components/layout/UserLayout";

import Home from "./pages/Home";
import Shop from "./pages/Shop";
import ProductDetails from "./pages/ProductDetails";
import NotFound from "./pages/NotFound";
import Wishlist from "./pages/Wishlist";
import Cart from "./pages/Cart";

import Login from "./pages/Login";
import Register from "./pages/Register";
import Profile from "./pages/Profile";

import Checkout from "./pages/Checkout";
import MyOrders from "./pages/MyOrders";
import Notifications from "./pages/Notifications";

import NewArrivals from "./pages/NewArrivals";
import ForgotPassword from "./pages/ForgotPassword";
import VerifyOTP from "./pages/VerfiyOTP";
import ResetPassword from "./pages/ResetPassword";

// Wallet Pages
import Wallet from "./pages/Wallet";
import WalletTransactions from "./pages/WalletTransaction.jsx";

// VIP Membership
import Membership from "./pages/Membership";

import ProtectedRoute from "./components/auth/ProtectedRoute";
import AIShoppingAssistant from "./pages/AIShoppingAssistant.jsx";

function App() {
    return (
        <ThemeProvider>
            <BrowserRouter>
                <Toaster
                    position="top-right"
                    toastOptions={{
                        duration: 2500,
                        style: {
                            borderRadius: "12px",
                            background: "#171717",
                            color: "#fff",
                        },
                    }}
                />

                <Routes>
                    <Route element={<UserLayout />}>

                        {/* Public Routes */}
                        <Route path="/" element={<Home />} />
                        <Route path="/shop" element={<Shop />} />
                        <Route path="/newarrivals" element={<NewArrivals />} />
                        <Route path="/product/:id" element={<ProductDetails />} />

                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        <Route path="/forgot-password" element={<ForgotPassword />} />
                        <Route path="/verify-otp" element={<VerifyOTP />} />
                        <Route path="/reset-password" element={<ResetPassword />} />

                        <Route path="/wishlist" element={<Wishlist />} />
                        <Route path="/cart" element={<Cart />} />

                        {/* Protected Routes */}
                        <Route element={<ProtectedRoute />}>

                            <Route path="/profile" element={<Profile />} />
                            <Route path="/checkout" element={<Checkout />} />
                            <Route path="/my-orders" element={<MyOrders />} />
                            <Route path="/notifications" element={<Notifications />} />

                            {/* Wallet & Reward Points */}
                            <Route path="/wallet" element={<Wallet />} />

                            <Route
                                path="/wallet/transactions"
                                element={<WalletTransactions />}
                            />

                            <Route
                                path="/ai-assistant"
                                element={<AIShoppingAssistant />}
                            />

                            {/* VIP Membership */}
                            <Route
                                path="/membership"
                                element={<Membership />}
                            />

                        </Route>

                        {/* Not Found */}
                        <Route path="*" element={<NotFound />} />

                    </Route>
                </Routes>
            </BrowserRouter>
        </ThemeProvider>
    );
}

export default App;
