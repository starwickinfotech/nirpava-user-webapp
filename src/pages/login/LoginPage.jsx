
import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    RecaptchaVerifier,
    signInWithPhoneNumber,
} from "firebase/auth";

import { auth } from "../../services/firebase";
import api from "../../services/api";
import "./LoginPage.css";

function LoginPage() {
    const navigate = useNavigate();

    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [confirmation, setConfirmation] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [success, setSuccess] = useState("");

    // Setup Firebase reCAPTCHA
    const setupRecaptcha = () => {
        if (!window.recaptchaVerifier) {
            window.recaptchaVerifier = new RecaptchaVerifier(
                auth,
                "recaptcha-container",
                {
                    size: "normal",
                    callback: () => {},
                    "expired-callback": () => {
                        setError("reCAPTCHA expired. Please try again.");
                    },
                }
            );
        }

        return window.recaptchaVerifier;
    };

    // Send OTP
    const handleSendOtp = async () => {
        setError("");
        setSuccess("");

        if (!/^[6-9]\d{9}$/.test(phone)) {
            setError("Enter a valid 10-digit Indian mobile number.");
            return;
        }

        try {
            setLoading(true);

            const verifier = setupRecaptcha();

            const result = await signInWithPhoneNumber(
                auth,
                `+91${phone}`,
                verifier
            );

            setConfirmation(result);
            setSuccess("OTP sent successfully to your mobile number.");
        } catch (err) {
            console.error("OTP Error:", err);

            setError(
                err.message || "Unable to send OTP. Please try again."
            );

            window.recaptchaVerifier?.clear();
            window.recaptchaVerifier = null;
        } finally {
            setLoading(false);
        }
    };

    // Verify OTP and Login
    const handleVerifyOtp = async () => {
        setError("");
        setSuccess("");

        if (!/^\d{6}$/.test(otp)) {
            setError("Enter the valid 6-digit OTP.");
            return;
        }

        if (!confirmation) {
            setError("Please request OTP first.");
            return;
        }

        try {
            setLoading(true);

            // Step 1: Verify Firebase OTP
            const result = await confirmation.confirm(otp);

            // Step 2: Get Firebase ID token
            const firebaseToken = await result.user.getIdToken();

            // Step 3: Verify customer with backend
            const response = await api.post(
                "/auth/customer/verify-otp",
                {
                    firebaseToken,
                }
            );

            if (!response.data.success) {
                throw new Error(
                    response.data.message ||
                    "Customer verification failed."
                );
            }

            const customerData = response.data.data;

            // Step 4: Existing customer login
            if (customerData.isRegistered) {
                const loginResponse = await api.post(
                    "/auth/customer/login",
                    {
                        firebaseToken,
                    }
                );

                if (!loginResponse.data.success) {
                    throw new Error(
                        loginResponse.data.message ||
                        "Customer login failed."
                    );
                }

                const data = loginResponse.data.data;

                if (!data?.accessToken || !data?.refreshToken) {
                    throw new Error(
                        "Invalid login session received from server."
                    );
                }

                // Save customer session
                localStorage.setItem(
                    "customer_access_token",
                    data.accessToken
                );

                localStorage.setItem(
                    "customer_refresh_token",
                    data.refreshToken
                );

                localStorage.setItem(
                    "customer_user",
                    JSON.stringify(data.user)
                );

                setSuccess("Login successful! Redirecting...");

                navigate("/dashboard", { replace: true });
            } else {
                // Step 5: New customer registration
                navigate("/register", {
                    state: {
                        firebaseToken,
                        phone: customerData.phone,
                    },
                    replace: true,
                });
            }
        } catch (err) {
            console.error("Customer OTP/Login Error:", err);

            const message =
                err.response?.data?.message ||
                err.message ||
                "Unable to verify OTP. Please try again.";

            setError(message);
        } finally {
            setLoading(false);
        }
    };

    // Change mobile number
    const handleChangeMobile = () => {
        window.recaptchaVerifier?.clear();
        window.recaptchaVerifier = null;

        setConfirmation(null);
        setOtp("");
        setError("");
        setSuccess("");
    };

    // Continue as Guest
    const handleGuestLogin = () => {
        setError("");
        setSuccess("");

        navigate("/dashboard", { replace: true });
    };

    return (
        <div className="login-page">
            <div className="login-container">

                <div className="login-brand">
                    NIPARVA
                </div>

                <div className="login-brand-subtitle">
                    THE WORLD OF LUXURY
                </div>

                <h1>Welcome Back</h1>

                <p>
                    Login with your mobile number to continue.
                </p>

                {!confirmation ? (
                    <div className="login-form">

                        <label htmlFor="mobile">
                            Mobile Number
                        </label>

                        <div className="mobile-input">
                            <span>+91</span>

                            <input
                                id="mobile"
                                type="tel"
                                placeholder="Enter mobile number"
                                maxLength={10}
                                value={phone}
                                onChange={(e) =>
                                    setPhone(
                                        e.target.value.replace(/\D/g, "")
                                    )
                                }
                                disabled={loading}
                            />
                        </div>

                        <div id="recaptcha-container"></div>

                        <button
                            type="button"
                            onClick={handleSendOtp}
                            disabled={loading}
                        >
                            {loading
                                ? "Sending OTP..."
                                : "Send OTP"}
                        </button>

                    </div>
                ) : (
                    <div className="login-form">

                        <label htmlFor="otp">
                            Enter OTP
                        </label>

                        <div className="mobile-input">
                            <input
                                id="otp"
                                type="text"
                                placeholder="Enter 6-digit OTP"
                                maxLength={6}
                                value={otp}
                                onChange={(e) =>
                                    setOtp(
                                        e.target.value.replace(/\D/g, "")
                                    )
                                }
                                disabled={loading}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={handleVerifyOtp}
                            disabled={loading}
                        >
                            {loading
                                ? "Verifying..."
                                : "Verify OTP"}
                        </button>

                        <button
                            type="button"
                            className="change-mobile-button"
                            onClick={handleChangeMobile}
                            disabled={loading}
                        >
                            Change Mobile Number
                        </button>

                    </div>
                )}

                {error && (
                    <p className="login-error">
                        {error}
                    </p>
                )}

                {success && (
                    <p className="login-success">
                        {success}
                    </p>
                )}

                {/* Guest Login */}
                <div className="guest-login-section">

                    <div className="guest-login-divider">
                        <span>OR</span>
                    </div>

                    <button
                        type="button"
                        className="guest-login-button"
                        onClick={handleGuestLogin}
                        disabled={loading}
                    >
                        Continue as Guest
                    </button>

                    <p className="guest-login-note">
                        Explore NIPARVA without creating an account.
                    </p>

                </div>

                <p className="login-footer">
                    Secure login powered by Firebase.
                </p>

            </div>
        </div>
    );
}

export default LoginPage;
