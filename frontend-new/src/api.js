// Backend runs on port 6427 (see backend .env). Override with VITE_API_URL in frontend-new/.env
const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:6427").replace(/\/+$/, "");
const REQUEST_TIMEOUT_MS = 15000;

/*
 * Real backend routes (server.js -> app.js mounts):
 *   POST /api/users/login
 *   POST /api/users/Register
 *   GET  /api/foods/foods
 *   GET  /api/foods/foods/:name
 *   POST /api/foods/addFoodTrack   (declared as router.post("addFoodTrack") -> missing "/" in backend, currently unreachable)
 *   POST /api/tracks/addFoodTrack
 *   GET  /api/tracks/mytrack/:id
 *   GET  /api/tracks/mytrack/:id/:date
 */

export function getToken() {
    return localStorage.getItem("Token");
}

export function setToken(token) {
    localStorage.setItem("Token", token);
    // Ensure no legacy plain-text user payload remains in localStorage
    localStorage.removeItem("user");
}

export function clearAuth() {
    localStorage.removeItem("Token");
    localStorage.removeItem("user");
}

// The backend login response only contains { message, Token }. The JWT payload holds { id, role, email }.
export function decodeToken(token) {
    try {
        const part = String(token).split(".")[1];
        if (!part) return null;
        const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
        const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
        const json = decodeURIComponent(
            atob(padded)
                .split("")
                .map((c) => "%" + c.charCodeAt(0).toString(16).padStart(2, "0"))
                .join("")
        );
        return JSON.parse(json);
    } catch {
        return null;
    }
}

// Backend has no profile endpoint, so name/age/height/weight entered at registration are cached locally (never the password).
const PROFILE_CACHE_PREFIX = "nutrify_profile:";

export function saveProfileCache(email, profile) {
    try {
        localStorage.setItem(
            PROFILE_CACHE_PREFIX + String(email).trim().toLowerCase(),
            JSON.stringify(profile)
        );
    } catch {
        // storage unavailable - profile extras are optional
    }
}

function readProfileCache(email) {
    try {
        const raw = localStorage.getItem(PROFILE_CACHE_PREFIX + String(email || "").trim().toLowerCase());
        return raw ? JSON.parse(raw) : {};
    } catch {
        return {};
    }
}

// "2026-12-10" -> "10/12/2026" (the d/m/yyyy string the backend stores and filters on)
export function toBackendDate(isoDate) {
    const [year, month, day] = String(isoDate).split("-").map(Number);
    if (!year || !month || !day) return undefined;
    return `${day}/${month}/${year}`;
}

async function apiRequest(path, { method = "GET", body, auth = false } = {}) {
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
    const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response;
    try {
        response = await fetch(`${API_BASE_URL}${path}`, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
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
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        const text = await response.text();
        data = text ? { message: text } : null;
    }

    if (!response.ok) {
        const error = new Error(data?.message || `Request failed (${response.status})`);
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
        // userSchema requires role; self-registration is always a normal "User"
        body: { role: "User", ...payload },
    });
}

export function loginUserApi(credentials) {
    return apiRequest("/api/users/login", {
        method: "POST",
        body: credentials,
    });
}

// Backend has no GET /me. Session info is read from the JWT payload (id, role, email) plus the locally cached profile.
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
        name: cached.name || (payload.email ? payload.email.split("@")[0] : "User"),
    };
}

export function getFoodsApi() {
    return apiRequest("/api/foods/foods", { auth: true });
}

export async function searchFoodsApi(name) {
    try {
        return await apiRequest(`/api/foods/foods/${encodeURIComponent(name)}`, { auth: true });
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
            // backend filters by "d/m/yyyy"; send it explicitly instead of relying on its server-locale default
            date: payload.date ? toBackendDate(payload.date) : undefined,
        },
        auth: true,
    });
}

export function getMyTrackApi(userId) {
    return apiRequest(`/api/tracks/mytrack/${encodeURIComponent(userId)}`, { auth: true });
}

export function getMyTrackByDateApi(userId, date) {
    // noon local time avoids the server shifting a date-only ISO string (UTC midnight) to the previous day
    return apiRequest(
        `/api/tracks/mytrack/${encodeURIComponent(userId)}/${encodeURIComponent(`${date}T12:00:00`)}`,
        { auth: true }
    );
}

// The backend has no DELETE route for tracked items, so no request is sent.
export function deleteTrackItemApi() {
    return Promise.reject(
        unsupported("Removing tracked items is not supported by the backend yet (no DELETE route exists).")
    );
}

// Declared in backend foodRoutes.js as router.post("addFoodTrack", ...) -> should be "/addFoodTrack" (missing slash), so it 404s until fixed.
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

// The backend controller User exists but no route exposes it, so no request is sent.
export function getAllUsersApi() {
    return apiRequest("/api/users/users", {
        method: "GET",
        auth: true
    });
}