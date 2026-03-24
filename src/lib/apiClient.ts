import AsyncStorage from '@react-native-async-storage/async-storage';

const API_BASE = 'http://localhost:3001'; // Update for production

const getToken = async (): Promise<string | null> => {
    return await AsyncStorage.getItem('access_token');
};

const authHeaders = async (token?: string | null): Promise<Record<string, string>> => {
    const t = token || await getToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (t) headers['Authorization'] = `Bearer ${t}`;
    return headers;
};

const handleResponse = async (res: Response) => {
    if (!res.ok) {
        const error = await res.json().catch(() => ({ error: res.statusText }));
        throw new Error(error.error || error.message || `HTTP ${res.status}`);
    }
    return res.json();
};

export const apiClient = {
    get: async (path: string, token?: string | null) => {
        const headers = await authHeaders(token);
        const res = await fetch(`${API_BASE}${path}`, { headers });
        return handleResponse(res);
    },

    post: async (path: string, body?: any, token?: string | null) => {
        const headers = await authHeaders(token);
        const res = await fetch(`${API_BASE}${path}`, {
            method: 'POST',
            headers,
            body: body ? JSON.stringify(body) : undefined
        });
        return handleResponse(res);
    },

    put: async (path: string, body?: any, token?: string | null) => {
        const headers = await authHeaders(token);
        const res = await fetch(`${API_BASE}${path}`, {
            method: 'PUT',
            headers,
            body: body ? JSON.stringify(body) : undefined
        });
        return handleResponse(res);
    },

    delete: async (path: string, token?: string | null) => {
        const headers = await authHeaders(token);
        const res = await fetch(`${API_BASE}${path}`, {
            method: 'DELETE',
            headers
        });
        return handleResponse(res);
    },

    upload: async (path: string, formData: FormData, token?: string | null) => {
        const t = token || await getToken();
        const headers: Record<string, string> = {};
        if (t) headers['Authorization'] = `Bearer ${t}`;
        const res = await fetch(`${API_BASE}${path}`, {
            method: 'POST',
            headers,
            body: formData
        });
        return handleResponse(res);
    },

    getFileUrl: (filePath: string) => `${API_BASE}/uploads/${filePath}`,

    // Auth helpers
    saveTokens: async (accessToken: string, refreshToken: string) => {
        await AsyncStorage.setItem('access_token', accessToken);
        await AsyncStorage.setItem('refresh_token', refreshToken);
    },

    clearTokens: async () => {
        await AsyncStorage.removeItem('access_token');
        await AsyncStorage.removeItem('refresh_token');
    },

    getStoredToken: getToken,
};

export { API_BASE };
