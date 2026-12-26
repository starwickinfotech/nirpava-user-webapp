
import React, { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

import api from "../../services/api";
import "./RegisterPage.css";

function RegisterPage() {
    const location = useLocation();
    const navigate = useNavigate();

    const firebaseToken = location.state?.firebaseToken;
    const phone = location.state?.phone;

    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const handleRegister = async (e) => {
        e.preventDefault();
        setError("");

        if (!firebaseToken || !phone) {
            setError("Verification session missing. Please verify your mobile number again.");
            return;
        }

        if (!name.trim()) {
            setError("Please enter your full name.");
            return;
        }

        try {
            setLoading(true);

            const response = await api.post("/auth/customer/register", {
                firebaseToken,
                name: name.trim(),
                email: email.trim() || null,
            });

            if (!response.data.success) {
                throw new Error(
                    response.data.message || "Registration failed."
                );
            }

            const data = response.data.data;

            if (!data?.accessToken || !data?.refreshToken) {
                throw new Error("Invalid customer session received.");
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

            navigate("/dashboard", { replace: true });

            // Save customer session
            localStorage.setItem(
                "customer_access_token",
                session.accessToken
            );

            localStorage.setItem(
                "customer_refresh_token",
                session.refreshToken
            );

            localStorage.setItem(
                "customer_user",
                JSON.stringify(data.user)
            );

            navigate("/dashboard", { replace: true });
        } catch (err) {
            console.error("Customer Registration Error:", err);

            setError(
                err.response?.data?.message ||
                err.message ||
                "Unable to create account. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    if (!firebaseToken || !phone) {
        return (
            <div className="register-page">
                <div className="register-container">
                    <h1>Verification Required</h1>
                    <p>Please verify your mobile number before creating an account.</p>

                    <button
                        type="button"
                        onClick={() => navigate("/login", { replace: true })}
                    >
                        Go to Login
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="register-page">
            <div className="register-container">
                <div className="register-brand">NIPARVA</div>
                <div className="register-brand-subtitle">
                    THE WORLD OF LUXURY
                </div>
                <h1>Create Account</h1>

                <p>Complete your details to get started.</p>

                <form onSubmit={handleRegister}>
                    <label htmlFor="register-phone">Verified Mobile Number</label>

                    <input
                        id="register-phone"
                        type="tel"
                        value={phone}
                        readOnly
                    />

                    <label htmlFor="register-name">Full Name</label>

                    <input
                        id="register-name"
                        type="text"
                        placeholder="Enter your full name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        maxLength={150}
                        required
                        disabled={loading}
                    />

                    <label htmlFor="register-email">
                        Email Address (Optional)
                    </label>

                    <input
                        id="register-email"
                        type="email"
                        placeholder="Enter your email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        disabled={loading}
                    />

                    {error && (
                        <p className="register-error">{error}</p>
                    )}

                    <button type="submit" disabled={loading}>
                        {loading ? "Creating Account..." : "Create Account"}
                    </button>
                </form>
            </div>
        </div>
    );
}

export default RegisterPage;
