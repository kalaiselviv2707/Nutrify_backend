
const API_BASE_URL = (
    import.meta.env.VITE_API_URL ||
    "http://localhost:6427"
).replace(/\/+$/, "");

const REQUEST_TIMEOUT_MS = 15000;

export function getToken() {
    return localStorage.getItem("Token");
}

export function setToken(token) {
    localStorage.setItem("Token", token);
    localStorage.removeItem("user");
}

export function clearAuth() {
    localStorage.removeItem("Token");
    localStorage.removeItem("user");
}

export function decodeToken(token) {
    try {
        const part = String(token).split(".")[1];

        if (!part) return null;

        const base64 = part
            .replace(/-/g, "+")
            .replace(/_/g, "/");

        const padded =
            base64 + "=".repeat((4 - (base64.length % 4)) % 4);

        const json = decodeURIComponent(
            atob(padded)
                .split("")
                .map(
                    (c) =>
                        "%" +
                        c.charCodeAt(0)
                            .toString(16)
                            .padStart(2, "0")
                )
                .join("")
        );

        return JSON.parse(json);
    } catch {
        return null;
    }
}

const PROFILE_CACHE_PREFIX = "nutrify_profile:";

export function saveProfileCache(email, profile) {
    try {
        localStorage.setItem(
            PROFILE_CACHE_PREFIX +
                String(email).trim().toLowerCase(),
            JSON.stringify(profile)
        );
    } catch {
        // Storage unavailable
    }
}

function readProfileCache(email) {
    try {
        const raw = localStorage.getItem(
            PROFILE_CACHE_PREFIX +
                String(email || "").trim().toLowerCase()
        );

        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

export function toBackendDate(isoDate) {
    const [year, month, day] = String(isoDate)
        .split("-")
        .map(Number);

    if (!year || !month || !day) return undefined;

    return `${day}/${month}/${year}`;
}

async function apiRequest(
    path,
    { method = "GET", body, auth = false } = {}
) {
    const headers = {
        "Content-Type": "application/json",
    };

    if (auth) {
        const token = getToken();

        if (!token) {
            const err = new Error("Unauthorized User");
            err.status = 401;
            throw err;
        }

        headers.Authorization = `Bearer ${token}`;
    }

    const controller = new AbortController();

    const timer = setTimeout(
        () => controller.abort(),
        REQUEST_TIMEOUT_MS
    );

    let response;

    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers,
            body: body !== undefined
                ? JSON.stringify(body)
                : undefined,
            signal: controller.signal,
        });
    } catch (networkErr) {
        const err = new Error(
            networkErr?.name === "AbortError"
                ? "The server took too long to respond. Please try again."
                : `Cannot reach the server at ${API_BASE_URL}. Make sure the backend is running.`
        );

        err.status = 0;
        throw err;
    } finally {
        clearTimeout(timer);
    }

    let data;

    const contentType =
        response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        const text = await response.text();
        data = text ? { message: text } : null;
    }

    if (!response.ok) {
        const error = new Error(
            data?.message || `Request failed (${response.status})`
        );

        error.status = response.status;
        error.data = data;

        throw error;
    }

    return data;
}

function unsupported(message) {
    const err = new Error(message);
    err.status = 501;
    return err;
}

export function registerUserApi(payload) {
    return apiRequest("/api/users/Register", {
        method: "POST",
        body: { role: "User", ...payload },
    });
}

export function loginUserApi(credentials) {
    return apiRequest("/api/users/login", {
        method: "POST",
        body: credentials,
    });
}

export async function getProfileApi() {
    const token = getToken();

    const payload = token ? decodeToken(token) : null;

    if (!payload || !payload.id) {
        const err = new Error("Unauthorized User");
        err.status = 401;
        throw err;
    }

    if (payload.exp && payload.exp * 1000 < Date.now()) {
        const err = new Error("Session expired");
        err.status = 401;
        throw err;
    }

    const cached = readProfileCache(payload.email);

    return {
        ...cached,
        _id: payload.id,
        id: payload.id,
        email: payload.email,
        role: payload.role,
        name:
            cached.name ||
            (payload.email
                ? payload.email.split("@")[0]
                : "User"),
    };
}

export function getFoodsApi() {
    return apiRequest("/api/foods/foods", {
        auth: true,
    });
}

export async function searchFoodsApi(name) {
    try {
        return await apiRequest(
            `/api/foods/foods/${encodeURIComponent(name)}`,
            { auth: true }
        );
    } catch (err) {
        if (err.status === 404) {
            return [];
        }

        throw err;
    }
}

export function addFoodTrackApi(payload) {
    return apiRequest("/api/tracks/addFoodTrack", {
        method: "POST",
        body: {
            ...payload,
            date: payload.date
                ? toBackendDate(payload.date)
                : undefined,
        },
        auth: true,
    });
}

export function getMyTrackApi(userId) {
    return apiRequest(
        `/api/tracks/mytrack/${encodeURIComponent(userId)}`,
        { auth: true }
    );
}

export function getMyTrackByDateApi(userId, date) {
    const formattedDate = toBackendDate(date) ?? date;

    return apiRequest(
        `/api/tracks/mytrack/${encodeURIComponent(userId)}/${encodeURIComponent(formattedDate)}`,
        { auth: true }
    );
}

export function deleteTrackItemApi() {
    return Promise.reject(
        unsupported(
            "Removing tracked items is not supported by the backend yet (no DELETE route exists)."
        )
    );
}

export async function addNewFoodApi(payload) {
    try {
        return await apiRequest("/api/foods/addFoodTrack", {
            method: "POST",
            body: payload,
            auth: true,
        });
    } catch (err) {
        if (err.status === 404) {
            throw unsupported(
                "Adding new foods is not reachable on the backend: route POST /api/foods/addFoodTrack is declared without a leading '/'."
            );
        }

        throw err;
    }
}

export function getAllUsersApi() {
    return Promise.reject(
        unsupported(
            "Listing all users is not exposed by the backend yet."
        )
    );
}
