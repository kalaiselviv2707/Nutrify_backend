
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { clearAuth, getProfileApi, getToken } from "./api";

function ProtectedRoute({ children }) {
    const token = getToken();

    const [status, setStatus] = useState(
        token ? "checking" : "unauthorized"
    );

    const [authData, setAuthData] = useState(null);

    useEffect(() => {
        if (!token) {
            setStatus("unauthorized");
            return;
        }

        let active = true;

        async function verifySession() {
            try {
                const profile = await getProfileApi();

                if (active) {
                    setAuthData(profile);
                    setStatus("authorized");
                }
            } catch (error) {
                if (active) {
                    clearAuth();
                    setAuthData(null);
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
                <div
                    className="loading-spinner"
                    aria-label="Verifying session"
                />
                <p>Verifying your Nutrify session...</p>
            </div>
        );
    }

    if (!authData) {
        return <Navigate to="/login" replace />;
    }

    return typeof children === "function"
        ? children(authData, authData.foods || [])
        : children;
}

export default ProtectedRoute;
