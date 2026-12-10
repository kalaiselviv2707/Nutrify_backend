import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { clearAuth, decodeToken, getProfileApi, getToken, loginUserApi, setToken } from './api';
import './Auth.css';

function EyeIcon({ open }) {
    if (open) {
        return (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
                <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                <line x1="1" y1="1" x2="23" y2="23" />
            </svg>
        );
    }
    return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
        </svg>
    );
}

function Login({ defaultMode = "user" }) {
    const navigate = useNavigate();
    const location = useLocation();

    const [loginMode, setLoginMode] = useState(defaultMode);
    const [showPassword, setShowPassword] = useState(false);
    const [email, setEmail] = useState(location.state?.registeredEmail || "");
    const [password, setPassword] = useState("");
    const [error, setError] = useState("");
    const [successMsg, setSuccessMsg] = useState(location.state?.successMessage || "");
    const [submitting, setSubmitting] = useState(false);

    useEffect(() => {
        let active = true;
        async function checkExistingToken() {
            const token = getToken();
            if (!token) return;
            try {
                await getProfileApi();
                if (active) {
                    navigate("/dashboard", { replace: true });
                }
            } catch {
                clearAuth();
            }
        }
        checkExistingToken();
        return () => {
            active = false;
        };
    }, [navigate]);

    async function loginUser(e) {
        e.preventDefault();
        setError("");
        setSuccessMsg("");

        const trimmedEmail = email.trim();
        if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
            setError("Please enter a valid email address.");
            return;
        }
        if (!password) {
            setError("Please enter your password.");
            return;
        }

        setSubmitting(true);
        try {
            const response = await loginUserApi({
                email: trimmedEmail,
                password,
            });

            if (response?.Token) {
                const userRole = String(decodeToken(response.Token)?.role || "").toLowerCase();
                if (loginMode === "admin" && userRole !== "admin") {
                    clearAuth();
                    setError("Access denied: This account does not have Admin role.");
                    return;
                }
                setToken(response.Token);
                navigate("/dashboard", { replace: true });
            } else {
                setError(response?.message || "Authentication failed.");
            }
        } catch (err) {
            setError(err.message || "Unable to sign in. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <div className="main">
            <div className="auth-container">
                <div className="auth-visual">
                    <div className="auth-hero-frame">
                        <img
                            src="/nutrify-left.jpg"
                            alt="Nutrify healthy food bowl and green smoothie"
                            className="auth-hero-img"
                        />
                    </div>
                </div>

                <div className="register-box">
                    <div className="brand-pill">
                        <span className="brand-dot" />
                        <span>Nutrify Wellness</span>
                    </div>

                    <h1>{loginMode === "admin" ? "Admin Sign In" : "Welcome Back"}</h1>
                    <p className="auth-subtitle">
                        {loginMode === "admin"
                            ? "Sign in with your Admin credentials to manage foods and users."
                            : "Sign in to track your daily nutrition, calories, and healthy habits."}
                    </p>

                    <div className="role-tabs" role="tablist" aria-label="Login mode">
                        <button
                            type="button"
                            role="tab"
                            aria-selected={loginMode === "user"}
                            className={`role-tab-btn ${loginMode === "user" ? "active" : ""}`}
                            onClick={() => {
                                setLoginMode("user");
                                setError("");
                            }}
                        >
                            User Login
                        </button>
                        <button
                            type="button"
                            role="tab"
                            aria-selected={loginMode === "admin"}
                            className={`role-tab-btn ${loginMode === "admin" ? "active" : ""}`}
                            onClick={() => {
                                setLoginMode("admin");
                                setError("");
                            }}
                        >
                            Admin Login
                        </button>
                    </div>

                    {successMsg && (
                        <div className="status-banner success" role="status">
                            {successMsg}
                        </div>
                    )}

                    {error && (
                        <div className="status-banner error" role="alert">
                            {error}
                        </div>
                    )}

                    <form onSubmit={loginUser} noValidate>
                        <div className="form-group">
                            <label htmlFor="login-email">Email Address</label>
                            <input
                                id="login-email"
                                type="email"
                                placeholder="you@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                autoComplete="email"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="login-password">Password</label>
                            <div className="password-box">
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoComplete="current-password"
                                    required
                                />
                                <button
                                    type="button"
                                    className="toggle-password-btn"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    <EyeIcon open={showPassword} />
                                </button>
                            </div>
                        </div>

                        <button type="submit" className="submit-btn" disabled={submitting}>
                            {submitting
                                ? "Signing In..."
                                : loginMode === "admin"
                                    ? "Sign In as Admin"
                                    : "Sign In to Dashboard"}
                        </button>
                    </form>

                    <div className="register-section">
                        <span>New to Nutrify?</span>
                        <Link to="/register" className="login-btn">
                            Create an Account
                        </Link>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Login;
