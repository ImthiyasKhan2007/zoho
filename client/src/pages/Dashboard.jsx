import { useState, useEffect, useCallback } from "react";
import api, { getFriendlyApiError } from "../api/axios";
import { useNavigate, Link } from "react-router-dom";
import { useToast } from "../components/Toast";
import AppShell from "../components/AppShell";

function Dashboard() {
    const [monitors, setMonitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [refreshing, setRefreshing] = useState(false);
    const [checkingId, setCheckingId] = useState(null);

    // Search & Filters
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [tagFilter, setTagFilter] = useState("all");

    // Add monitor form (renamed from `interval` so window.setInterval isn't shadowed!)
    const [name, setName] = useState("");
    const [url, setUrl] = useState("");
    const [checkInterval, setCheckInterval] = useState(5);
    const [submitting, setSubmitting] = useState(false);
    const [showAdvanced, setShowAdvanced] = useState(false);
    const [method, setMethod] = useState("GET");
    const [headersText, setHeadersText] = useState("");
    const [bodyText, setBodyText] = useState("");
    const [expectedStatusCode, setExpectedStatusCode] = useState("");
    const [keyword, setKeyword] = useState("");
    const [timeoutSec, setTimeoutSec] = useState(10);
    const [tagsInput, setTagsInput] = useState("");
    const [notes, setNotes] = useState("");
    const [alertThreshold, setAlertThreshold] = useState(1);
    const [checkType, setCheckType] = useState("http");
    const [port, setPort] = useState("");
    const [makePublic, setMakePublic] = useState(false);

    const navigate = useNavigate();
    const showToast = useToast();
    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const userId = user.id || user._id;

    const fetchMonitors = useCallback(async () => {
        try {
            const response = await api.get("/monitors");
            setMonitors(response.data.monitors || []);
            setError("");
        } catch (err) {
            setError(getFriendlyApiError(err, "Failed to load monitors. Please try again."));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            navigate("/login");
            return;
        }
        fetchMonitors();
        const poll = window.setInterval(fetchMonitors, 30000);
        return () => window.clearInterval(poll);
    }, [navigate, fetchMonitors]);

    const handleManualRefresh = async () => {
        setRefreshing(true);
        await fetchMonitors();
        setRefreshing(false);
        showToast("Monitors refreshed");
    };

    const handleAddMonitor = async (e) => {
        e.preventDefault();
        setSubmitting(true);
        setError("");

        const headersObj = {};
        if (headersText.trim()) {
            headersText.split("\n").forEach((line) => {
                const [key, ...rest] = line.split(":");
                if (key && rest.length) {
                    headersObj[key.trim()] = rest.join(":").trim();
                }
            });
        }

        const createdName = name.trim();
        const tags = tagsInput
            .split(",")
            .map((t) => t.trim())
            .filter(Boolean);

        try {
            await api.post("/monitors", {
                name: createdName,
                url: url.trim(),
                interval: Number(checkInterval),
                timeout: Number(timeoutSec) || 10,
                method,
                headers: headersObj,
                body: bodyText,
                expectedStatusCode: expectedStatusCode ? Number(expectedStatusCode) : null,
                keyword: keyword.trim(),
                tags,
                notes: notes.trim(),
                alertThreshold: Number(alertThreshold),
                checkType,
                port: checkType === "tcp" ? Number(port) : null,
                isPublic: makePublic,
            });
            setName("");
            setUrl("");
            setCheckInterval(5);
            setTimeoutSec(10);
            setMethod("GET");
            setHeadersText("");
            setBodyText("");
            setExpectedStatusCode("");
            setKeyword("");
            setTagsInput("");
            setNotes("");
            setAlertThreshold(1);
            setCheckType("http");
            setPort("");
            setMakePublic(false);
            setShowAdvanced(false);
            await fetchMonitors();
            showToast(`"${createdName}" added successfully`);
        } catch (err) {
            const msg = getFriendlyApiError(err, "Failed to add monitor.");
            setError(msg);
            showToast(msg, "error");
        } finally {
            setSubmitting(false);
        }
    };

    const handleCheckNow = async (monitor) => {
        setCheckingId(monitor._id);
        try {
            const res = await api.post(`/monitors/${monitor._id}/check`);
            await fetchMonitors();
            const status = res.data?.monitor?.status;
            showToast(
                `"${monitor.name}" is ${String(status || "checked").toUpperCase()} (${res.data?.check?.responseTime ?? 0}ms)`,
                status === "down" ? "error" : "success"
            );
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to check monitor"), "error");
        } finally {
            setCheckingId(null);
        }
    };

    const handleDelete = async (id, monitorName) => {
        if (!window.confirm(`Delete "${monitorName}"?`)) return;
        try {
            await api.delete(`/monitors/${id}`);
            fetchMonitors();
            showToast("Monitor deleted");
        } catch (err) {
            const msg = getFriendlyApiError(err, "Failed to delete monitor.");
            setError(msg);
            showToast(msg, "error");
        }
    };

    const handleTogglePause = async (monitor) => {
        try {
            await api.put(`/monitors/${monitor._id}`, { isActive: !monitor.isActive });
            fetchMonitors();
            showToast(monitor.isActive ? `"${monitor.name}" paused` : `"${monitor.name}" resumed`);
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to update monitor"), "error");
        }
    };

    const handleTogglePublic = async (monitor) => {
        try {
            await api.put(`/monitors/${monitor._id}`, { isPublic: !monitor.isPublic });
            fetchMonitors();
            showToast(monitor.isPublic ? "Removed from public status page" : "Added to public status page");
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to update monitor"), "error");
        }
    };

    const handleCopyStatusUrl = () => {
        if (!userId) return;
        const statusUrl = `${window.location.origin}/status/${userId}`;
        navigator.clipboard?.writeText(statusUrl);
        showToast("Public status page URL copied!");
    };

    const upCount = monitors.filter((m) => m.status === "up").length;
    const downCount = monitors.filter((m) => m.status === "down").length;
    const pausedCount = monitors.filter((m) => !m.isActive).length;
    const measured = monitors.filter((m) => m.lastResponseTime != null);
    const avgLatency =
        measured.length > 0
            ? Math.round(measured.reduce((sum, m) => sum + m.lastResponseTime, 0) / measured.length)
            : null;

    const allTags = Array.from(new Set(monitors.flatMap((m) => m.tags || []))).sort();

    const filteredMonitors = monitors.filter((m) => {
        const q = search.trim().toLowerCase();
        const matchesSearch =
            !q ||
            m.name.toLowerCase().includes(q) ||
            m.url.toLowerCase().includes(q) ||
            (m.tags || []).some((t) => t.toLowerCase().includes(q));
        const matchesStatus =
            statusFilter === "all"
                ? true
                : statusFilter === "paused"
                    ? !m.isActive
                    : m.status === statusFilter;
        const matchesTag = tagFilter === "all" || (m.tags || []).includes(tagFilter);
        return matchesSearch && matchesStatus && matchesTag;
    });

    const statusStyles = {
        up: { color: "var(--up)", background: "var(--up-bg)" },
        down: { color: "var(--down)", background: "var(--down-bg)" },
        pending: { color: "var(--pending)", background: "var(--pending-bg)" },
    };

    return (
        <AppShell
            title="Dashboard"
            subtitle="Overview of your websites, APIs & ports"
            onRefresh={handleManualRefresh}
            refreshing={refreshing}
        >
            {/* KPI CARDS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "12px", marginBottom: "22px" }}>
                <StatCard label="Total monitors" value={monitors.length} />
                <StatCard label="Operational (Up)" value={upCount} color="var(--up)" />
                <StatCard label="Down" value={downCount} color={downCount > 0 ? "var(--down)" : undefined} />
                <StatCard label="Avg latency" value={avgLatency != null ? `${avgLatency} ms` : "—"} color="var(--accent)" />
            </div>

            {error && (
                <div style={{ background: "var(--down-bg)", border: "1px solid var(--down)", color: "var(--down)", padding: "12px 14px", borderRadius: "var(--radius)", fontSize: "13px", marginBottom: "18px" }}>
                    {error}
                </div>
            )}

            {/* ADD MONITOR CARD */}
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px", marginBottom: "24px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "16px" }}>
                    <h3 style={{ fontSize: "15px" }}>Add a monitor</h3>
                    {userId && (
                        <button type="button" onClick={handleCopyStatusUrl} style={subtleBtn}>
                            🔗 Copy public status URL
                        </button>
                    )}
                </div>

                <form onSubmit={handleAddMonitor} style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <button
                            type="button"
                            onClick={() => setCheckType("http")}
                            style={pillStyle(checkType === "http")}
                        >
                            🌐 Website / API
                        </button>
                        <button
                            type="button"
                            onClick={() => setCheckType("tcp")}
                            style={pillStyle(checkType === "tcp")}
                        >
                            🔌 Network Port (TCP)
                        </button>
                    </div>

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: "10px", alignItems: "center" }}>
                        <input
                            type="text"
                            placeholder="Monitor name"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            style={inputStyle}
                        />
                        <input
                            type={checkType === "tcp" ? "text" : "url"}
                            placeholder={checkType === "tcp" ? "Host or IP (e.g. db.example.com)" : "https://example.com"}
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            required
                            style={inputStyle}
                        />
                        {checkType === "tcp" && (
                            <input
                                type="number"
                                min={1}
                                max={65535}
                                placeholder="Port (e.g. 5432)"
                                value={port}
                                onChange={(e) => setPort(e.target.value)}
                                required
                                style={inputStyle}
                            />
                        )}
                        <select value={checkInterval} onChange={(e) => setCheckInterval(e.target.value)} style={inputStyle}>
                            <option value={1}>Every 1 min</option>
                            <option value={5}>Every 5 min</option>
                            <option value={10}>Every 10 min</option>
                            <option value={30}>Every 30 min</option>
                            <option value={60}>Every 60 min</option>
                        </select>
                        <button type="submit" disabled={submitting} style={primaryBtn}>
                            {submitting ? "Adding…" : "+ Add monitor"}
                        </button>
                    </div>

                    <div>
                        <button
                            type="button"
                            onClick={() => setShowAdvanced(!showAdvanced)}
                            style={{ background: "transparent", border: "none", color: "var(--accent)", fontSize: "12px", fontWeight: 500, padding: 0 }}
                        >
                            {showAdvanced ? "− Hide advanced options" : "+ Advanced options (method, keyword, timeout, tags, alerts)"}
                        </button>

                        {showAdvanced && (
                            <div style={{ marginTop: "12px", paddingTop: "12px", borderTop: "1px solid var(--border)", display: "grid", gap: "10px" }}>
                                {checkType === "http" && (
                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: "8px" }}>
                                        <select value={method} onChange={(e) => setMethod(e.target.value)} style={inputStyle}>
                                            <option value="GET">GET</option>
                                            <option value="HEAD">HEAD</option>
                                            <option value="POST">POST</option>
                                            <option value="PUT">PUT</option>
                                            <option value="PATCH">PATCH</option>
                                            <option value="DELETE">DELETE</option>
                                        </select>
                                        <input
                                            type="number"
                                            placeholder="Expected status (e.g. 200)"
                                            value={expectedStatusCode}
                                            onChange={(e) => setExpectedStatusCode(e.target.value)}
                                            style={inputStyle}
                                        />
                                        <input
                                            type="text"
                                            placeholder="Keyword assertion (optional)"
                                            value={keyword}
                                            onChange={(e) => setKeyword(e.target.value)}
                                            style={inputStyle}
                                        />
                                        <input
                                            type="number"
                                            min={2}
                                            max={60}
                                            placeholder="Timeout (seconds)"
                                            value={timeoutSec}
                                            onChange={(e) => setTimeoutSec(e.target.value)}
                                            style={inputStyle}
                                        />
                                    </div>
                                )}

                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "8px" }}>
                                    <input
                                        type="text"
                                        placeholder="Tags (comma-separated, e.g. prod, api)"
                                        value={tagsInput}
                                        onChange={(e) => setTagsInput(e.target.value)}
                                        style={inputStyle}
                                    />
                                    <select value={alertThreshold} onChange={(e) => setAlertThreshold(e.target.value)} style={inputStyle}>
                                        <option value={1}>Alert after 1 failure</option>
                                        <option value={2}>Alert after 2 consecutive failures</option>
                                        <option value={3}>Alert after 3 consecutive failures</option>
                                        <option value={5}>Alert after 5 consecutive failures</option>
                                        <option value={10}>Alert after 10 consecutive failures</option>
                                    </select>
                                    <label style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-secondary)", padding: "0 6px" }}>
                                        <input
                                            type="checkbox"
                                            checked={makePublic}
                                            onChange={(e) => setMakePublic(e.target.checked)}
                                            style={{ accentColor: "var(--accent)" }}
                                        />
                                        Show on public status page
                                    </label>
                                </div>

                                {checkType === "http" && (
                                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))", gap: "8px" }}>
                                        <textarea
                                            placeholder={"Headers (one per line):\nAuthorization: Bearer token\nContent-Type: application/json"}
                                            value={headersText}
                                            onChange={(e) => setHeadersText(e.target.value)}
                                            rows={3}
                                            style={{ ...inputStyle, fontFamily: "JetBrains Mono, monospace", fontSize: "12px", resize: "vertical" }}
                                        />
                                        <textarea
                                            placeholder='Request body (JSON), e.g. {"ping": true}'
                                            value={bodyText}
                                            onChange={(e) => setBodyText(e.target.value)}
                                            rows={3}
                                            style={{ ...inputStyle, fontFamily: "JetBrains Mono, monospace", fontSize: "12px", resize: "vertical" }}
                                        />
                                    </div>
                                )}

                                <input
                                    type="text"
                                    placeholder="Optional notes / runbook link"
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    style={inputStyle}
                                />
                            </div>
                        )}
                    </div>
                </form>
            </div>

            {/* SEARCH & FILTER BAR */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: "10px", alignItems: "center", marginBottom: "16px" }}>
                <input
                    type="text"
                    placeholder="Search monitors by name, URL, or tag…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{ ...inputStyle, flex: "1 1 240px", background: "var(--surface)" }}
                />
                <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    {[
                        ["all", `All (${monitors.length})`],
                        ["up", `Up (${upCount})`],
                        ["down", `Down (${downCount})`],
                        ["paused", `Paused (${pausedCount})`],
                    ].map(([val, label]) => (
                        <button
                            key={val}
                            type="button"
                            onClick={() => setStatusFilter(val)}
                            style={pillStyle(statusFilter === val)}
                        >
                            {label}
                        </button>
                    ))}
                </div>
                {allTags.length > 0 && (
                    <select
                        value={tagFilter}
                        onChange={(e) => setTagFilter(e.target.value)}
                        style={{ ...inputStyle, background: "var(--surface)" }}
                    >
                        <option value="all">All tags</option>
                        {allTags.map((t) => (
                            <option key={t} value={t}>#{t}</option>
                        ))}
                    </select>
                )}
            </div>

            {/* MONITOR LIST */}
            {loading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading monitors…</p>
            ) : filteredMonitors.length === 0 ? (
                <div style={{ textAlign: "center", padding: "50px 20px", color: "var(--text-muted)", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
                    <p style={{ margin: 0 }}>
                        {monitors.length === 0 ? "No monitors yet. Add one above to get started." : "No monitors match your current filters."}
                    </p>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {filteredMonitors.map((monitor) => (
                        <div
                            key={monitor._id}
                            className="card-hover"
                            style={{
                                background: "var(--surface)",
                                border: "1px solid var(--border)",
                                borderRadius: "var(--radius)",
                                padding: "16px 20px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "12px",
                            }}
                        >
                            <div style={{ minWidth: "220px", flex: 1 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "5px" }}>
                                    <Link to={`/monitors/${monitor._id}`} style={{ fontWeight: 600, color: "var(--text-primary)", fontSize: "14px" }}>
                                        {monitor.name}
                                    </Link>
                                    <span style={{ ...badgeBase, ...statusStyles[monitor.status] }}>
                                        {monitor.status === "up" && (
                                            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--up)", animation: "pulse 1.6s ease-in-out infinite" }} />
                                        )}
                                        {monitor.status}
                                    </span>
                                    <span style={metaBadge}>
                                        {monitor.checkType === "tcp" ? `TCP :${monitor.port}` : monitor.method || "GET"}
                                    </span>
                                    {monitor.lastResponseTime != null && (
                                        <span style={metaBadge}>{monitor.lastResponseTime} ms</span>
                                    )}
                                    {!monitor.isActive && (
                                        <span style={{ ...badgeBase, color: "var(--text-muted)", background: "var(--border)" }}>
                                            Paused
                                        </span>
                                    )}
                                    {(monitor.tags || []).map((tag) => (
                                        <span key={tag} style={{ ...metaBadge, color: "var(--accent)" }}>
                                            #{tag}
                                        </span>
                                    ))}
                                </div>

                                {monitor.checkType === "tcp" ? (
                                    <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{monitor.url}:{monitor.port}</span>
                                ) : (
                                    <a href={monitor.url} target="_blank" rel="noreferrer" style={{ fontSize: "13px", wordBreak: "break-all" }}>
                                        {monitor.url}
                                    </a>
                                )}

                                <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "5px", display: "flex", gap: "12px", flexWrap: "wrap" }}>
                                    <span>Every {monitor.interval} min</span>
                                    {monitor.lastChecked && <span>Last checked {new Date(monitor.lastChecked).toLocaleTimeString()}</span>}
                                    {monitor.lastError && <span style={{ color: "var(--down)" }}>{monitor.lastError}</span>}
                                </div>
                            </div>

                            <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                                <button
                                    type="button"
                                    onClick={() => handleCheckNow(monitor)}
                                    disabled={checkingId === monitor._id}
                                    style={{ ...subtleBtn, color: "var(--up)", borderColor: "var(--up)" }}
                                >
                                    {checkingId === monitor._id ? "Checking…" : "▶ Check now"}
                                </button>
                                <button type="button" onClick={() => handleTogglePause(monitor)} style={subtleBtn}>
                                    {monitor.isActive ? "Pause" : "Resume"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleTogglePublic(monitor)}
                                    style={{
                                        ...subtleBtn,
                                        background: monitor.isPublic ? "var(--accent)" : "transparent",
                                        borderColor: monitor.isPublic ? "var(--accent)" : "var(--border)",
                                        color: monitor.isPublic ? "#fff" : "var(--text-secondary)",
                                    }}
                                >
                                    {monitor.isPublic ? "Public ✓" : "Make Public"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => handleDelete(monitor._id, monitor.name)}
                                    style={{ ...subtleBtn, color: "var(--down)" }}
                                >
                                    Delete
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </AppShell>
    );
}

function StatCard({ label, value, color }) {
    return (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "16px 18px" }}>
            <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginBottom: "6px" }}>{label}</div>
            <div style={{ fontSize: "26px", fontWeight: 700, color: color || "var(--text-primary)" }}>{value}</div>
        </div>
    );
}

const pillStyle = (active) => ({
    padding: "6px 13px",
    borderRadius: "20px",
    border: active ? "1px solid var(--accent)" : "1px solid var(--border)",
    background: active ? "var(--accent)" : "transparent",
    color: active ? "#fff" : "var(--text-secondary)",
    fontSize: "12px",
    fontWeight: 500,
});

const inputStyle = {
    background: "var(--bg)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)",
    padding: "9px 12px",
    color: "var(--text-primary)",
    outline: "none",
    fontSize: "13px",
};

const primaryBtn = {
    background: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: "var(--radius-sm)",
    padding: "9px 16px",
    fontWeight: 600,
    fontSize: "13px",
    whiteSpace: "nowrap",
};

const subtleBtn = {
    background: "transparent",
    border: "1px solid var(--border)",
    color: "var(--text-secondary)",
    borderRadius: "var(--radius-sm)",
    padding: "6px 11px",
    fontSize: "12px",
    fontWeight: 500,
};

const badgeBase = {
    display: "inline-flex",
    alignItems: "center",
    gap: "5px",
    fontSize: "10px",
    fontWeight: 700,
    padding: "3px 9px",
    borderRadius: "20px",
    textTransform: "uppercase",
    letterSpacing: "0.04em",
};

const metaBadge = {
    fontSize: "10px",
    fontWeight: 600,
    padding: "3px 8px",
    borderRadius: "20px",
    background: "var(--bg)",
    border: "1px solid var(--border)",
    color: "var(--text-secondary)",
};

export default Dashboard;
