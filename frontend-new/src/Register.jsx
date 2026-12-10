import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registerUserApi, saveProfileCache } from './api';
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

const initialForm = {
    name: "",
    email: "",
    age: "",
    height: "",
    weight: "",
    password: "",
};

function validateForm(values) {
    const errors = {};
    const name = values.name.trim();
    const email = values.email.trim();
    const age = Number(values.age);
    const height = Number(values.height);
    const weight = Number(values.weight);
    const password = values.password;

    if (name.length < 3) {
        errors.name = "Name must be at least 3 characters.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errors.email = "Enter a valid email address.";
    }

    if (!values.age || !Number.isFinite(age) || age < 16 || age > 120) {
        errors.age = "Age must be between 16 and 120.";
    }

    if (!values.height || !Number.isFinite(height) || height < 50 || height > 300) {
        errors.height = "Enter height in cm (50–300).";
    }

    if (!values.weight || !Number.isFinite(weight) || weight < 20 || weight > 500) {
        errors.weight = "Enter weight in kg (20–500).";
    }

    if (password.length < 8) {
        errors.password = "Password must be at least 8 characters.";
    } else if (!/[A-Z]/.test(password)) {
        errors.password = "Include at least one uppercase letter.";
    } else if (!/[a-z]/.test(password)) {
        errors.password = "Include at least one lowercase letter.";
    } else if (!/[0-9]/.test(password)) {
        errors.password = "Include at least one number.";
    } else if (!/[^A-Za-z0-9]/.test(password)) {
        errors.password = "Include at least one special character.";
    }

    return errors;
}

function Register() {
    const navigate = useNavigate();
    const [form, setForm] = useState(initialForm);
    const [errors, setErrors] = useState({});
    const [showPassword, setShowPassword] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [serverError, setServerError] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    useEffect(() => {
        if (!successMessage) return undefined;
        const timer = setTimeout(() => {
            navigate("/login", {
                state: {
                    registeredEmail: form.email.trim().toLowerCase(),
                    successMessage: "Account created! Please sign in with your credentials.",
                },
            });
        }, 1200);
        return () => clearTimeout(timer);
    }, [successMessage, navigate, form.email]);

    function handleChange(field) {
        return (e) => {
            const value = e.target.value;
            setForm((prev) => ({ ...prev, [field]: value }));
            if (errors[field]) {
                setErrors((prev) => ({ ...prev, [field]: "" }));
            }
            if (serverError) setServerError("");
        };
    }

    async function registerUser(e) {
        e.preventDefault();
        setServerError("");
        setSuccessMessage("");

        const validationErrors = validateForm(form);
        if (Object.keys(validationErrors).length > 0) {
            setErrors(validationErrors);
            return;
        }

        setSubmitting(true);
        try {
            const payload = {
                name: form.name.trim(),
                email: form.email.trim().toLowerCase(),
                age: Number(form.age),
                height: Number(form.height),
                weight: Number(form.weight),
                password: form.password,
            };

            const res = await registerUserApi(payload);
            saveProfileCache(payload.email, {
                name: payload.name,
                age: payload.age,
                height: payload.height,
                weight: payload.weight,
            });
            setSuccessMessage(res?.message || "User Created Successfully! Redirecting to login...");
        } catch (err) {
            setServerError(err.message || "Registration failed. Please try again.");
        } finally {
            setSubmitting(false);
        }
    }

    const passwordChecks = [
        { label: "8+ chars", met: form.password.length >= 8 },
        { label: "A-Z", met: /[A-Z]/.test(form.password) },
        { label: "a-z", met: /[a-z]/.test(form.password) },
        { label: "0-9", met: /[0-9]/.test(form.password) },
        { label: "Symbol", met: /[^A-Za-z0-9]/.test(form.password) },
    ];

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

                <div className="register-box register-box-wide">
                <div className="brand-pill">
                    <span className="brand-dot" />
                    <span>Join Nutrify</span>
                </div>

                <h1>Create Account</h1>
                <p className="auth-subtitle">
                    Set up your body profile to start tracking calories and nutrients.
                </p>

                {successMessage && (
                    <div className="status-banner success" role="status">
                        {successMessage}
                    </div>
                )}

                {serverError && (
                    <div className="status-banner error" role="alert">
                        {serverError}
                    </div>
                )}

                <form onSubmit={registerUser} noValidate>
                    <div className="form-group">
                        <label htmlFor="reg-name">Full Name</label>
                        <input
                            id="reg-name"
                            type="text"
                            placeholder="Enter your full name"
                            value={form.name}
                            onChange={handleChange("name")}
                            autoComplete="name"
                        />
                        {errors.name && <span className="field-error">{errors.name}</span>}
                    </div>

                    <div className="form-group">
                        <label htmlFor="reg-email">Email Address</label>
                        <input
                            id="reg-email"
                            type="email"
                            placeholder="you@example.com"
                            value={form.email}
                            onChange={handleChange("email")}
                            autoComplete="email"
                        />
                        {errors.email && <span className="field-error">{errors.email}</span>}
                    </div>

                    <div className="metrics-grid">
                        <div className="form-group">
                            <label htmlFor="reg-age">Age (yrs)</label>
                            <input
                                id="reg-age"
                                type="number"
                                min="16"
                                max="120"
                                placeholder="24"
                                value={form.age}
                                onChange={handleChange("age")}
                            />
                            {errors.age && <span className="field-error">{errors.age}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-height">Height (cm)</label>
                            <input
                                id="reg-height"
                                type="number"
                                min="50"
                                max="300"
                                placeholder="170"
                                value={form.height}
                                onChange={handleChange("height")}
                            />
                            {errors.height && <span className="field-error">{errors.height}</span>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="reg-weight">Weight (kg)</label>
                            <input
                                id="reg-weight"
                                type="number"
                                min="20"
                                max="500"
                                placeholder="68"
                                value={form.weight}
                                onChange={handleChange("weight")}
                            />
                            {errors.weight && <span className="field-error">{errors.weight}</span>}
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="reg-password">Password</label>
                        <div className="password-box">
                            <input
                                id="reg-password"
                                type={showPassword ? "text" : "password"}
                                placeholder="Create a strong password"
                                value={form.password}
                                onChange={handleChange("password")}
                                autoComplete="new-password"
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
                        {errors.password && <span className="field-error">{errors.password}</span>}

                        <div className="password-hints" aria-label="Password requirements">
                            {passwordChecks.map((check) => (
                                <span
                                    key={check.label}
                                    className={`hint-chip ${check.met ? "met" : ""}`}
                                >
                                    {check.met ? "✓ " : ""}{check.label}
                                </span>
                            ))}
                        </div>
                    </div>

                    <button
                        type="submit"
                        className="submit-btn"
                        disabled={submitting || Boolean(successMessage)}
                    >
                        {submitting ? "Creating Account..." : "Create Account"}
                    </button>
                </form>

                <div className="register-section">
                    <span>Already have an account?</span>
                    <Link to="/login" className="login-btn">
                        Sign In
                    </Link>
                </div>
                </div>
            </div>
        </div>
    );
}

export default Register;
