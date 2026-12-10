const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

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

    const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    let data;
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
        data = await response.json();
    } else {
        const text = await response.text();
        data = text ? { message: text } : null;
    }

    if (!response.ok) {
        const error = new Error(data?.message || "Request failed");
        error.status = response.status;
        error.data = data;
        throw error;
    }

    return data;
}

export function registerUserApi(payload) {
    return apiRequest("/register", {
        method: "POST",
        body: payload,
    });
}

export function loginUserApi(credentials) {
    return apiRequest("/login", {
        method: "POST",
        body: credentials,
    });
}

export function getProfileApi() {
    return apiRequest("/me", { auth: true });
}

export function getFoodsApi() {
    return apiRequest("/foods", { auth: true });
}

export async function searchFoodsApi(name) {
    try {
        return await apiRequest(`/foods/${encodeURIComponent(name)}`, { auth: true });
    } catch (err) {
        if (err.status === 404) {
            return [];
        }
        throw err;
    }
}

export function addFoodTrackApi(payload) {
    return apiRequest("/addFoodTrack", {
        method: "POST",
        body: payload,
        auth: true,
    });
}

export function getMyTrackApi(userId) {
    return apiRequest(`/mytrack/${encodeURIComponent(userId)}`, { auth: true });
}

export function getMyTrackByDateApi(userId, date) {
    return apiRequest(`/mytrack/${encodeURIComponent(userId)}/${encodeURIComponent(date)}`, {
        auth: true,
    });
}

export function deleteTrackItemApi(trackId) {
    return apiRequest(`/mytrack/${encodeURIComponent(trackId)}`, {
        method: "DELETE",
        auth: true,
    });
}

export function addNewFoodApi(payload) {
    return apiRequest("/addDish", {
        method: "POST",
        body: payload,
        auth: true,
    });
}

export function getAllUsersApi() {
    return apiRequest("/users", { auth: true });
}
