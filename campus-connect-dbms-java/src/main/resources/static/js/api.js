export async function apiFetch(url, options = {}) {
    const config = {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
    };
    const res = await fetch(url, config);
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;

    if (data && data.lastSql) {
        const panel = document.getElementById('sql-trace-panel');
        const code = document.getElementById('sql-trace-code');
        if (panel && code) {
            panel.classList.remove('hidden');
            code.textContent = data.lastSql;
        }
    }

    if (!res.ok) {
        const msg = (data && data.message) ? data.message : `Request failed (${res.status})`;
        const code = (data && data.errorCode) ? `[${data.errorCode}] ` : '';
        throw new Error(code + msg);
    }
    return data;
}
