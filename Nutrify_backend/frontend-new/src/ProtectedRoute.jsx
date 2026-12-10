import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { clearAuth, getProfileApi, getToken } from "./api";

function ProtectedRoute({ children }) {
    const token = getToken();
    const [status, setStatus] = useState(token ? "checking" : "unauthorized");
    const [user, setUser] = useState(null);

    useEffect(() => {
        if (!token) {
            return undefined;
        }

        let active = true;

        async function verifySession() {
            try {
                const profile = await getProfileApi();
                if (active) {
                    setUser(profile);
                    setStatus("authorized");
                }
            } catch {
                clearAuth();
                if (active) {
                    setStatus("unauthorized");
                }
            }
        }

        verifySession();

        return () => {
            active = false;
        };
    }, [token]);

    if (!token || status === "unauthorized") {
        return <Navigate to="/login" replace />;
    }

    if (status === "checking") {
        return (
            <div className="auth-loading-screen">
                <div className="loading-spinner" aria-label="Verifying session" />
                <p>Verifying your Nutrify session...</p>
            </div>
        );
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    return typeof children === "function" ? children(user) : children;
}

export default ProtectedRoute;
