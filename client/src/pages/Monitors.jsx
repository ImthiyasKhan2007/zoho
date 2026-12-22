import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import api, { getFriendlyApiError } from "../api/axios";
import AppShell from "../components/AppShell";
import { useToast } from "../components/Toast";

function Monitors() {
    const [monitors, setMonitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [typeFilter, setTypeFilter] = useState("all");
    const [checkingId, setCheckingId] = useState(null);
    const [refreshing, setRefreshing] = useState(false);

    const navigate = useNavigate();
    const showToast = useToast();

    const fetchMonitors = useCallback(async () => {
        try {
            const response = await api.get("/monitors");
            setMonitors(response.data.monitors || []);
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to load monitors"), "error");
        } finally {
            setLoading(false);
        }
    }, [showToast]);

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

    const handleDelete = async (e, id, name) => {
        e.stopPropagation();
        if (!window.confirm(`Delete "${name}"?`)) return;
        try {
            await api.delete(`/monitors/${id}`);
            fetchMonitors();
            showToast("Monitor deleted");
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to delete monitor"), "error");
        }
    };

    const handleManualRefresh = async () => {
        setRefreshing(true);
        await fetchMonitors();
        setRefreshing(false);
        showToast("Refreshed");
    };

    const handleTogglePause = async (e, monitor) => {
        e.stopPropagation();
        try {
            await api.put(`/monitors/${monitor._id}`, { isActive: !monitor.isActive });
            fetchMonitors();
            showToast(monitor.isActive ? `"${monitor.name}" paused` : `"${monitor.name}" resumed`);
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to update monitor"), "error");
        }
    };

    const handleCheckNow = async (e, monitor) => {
        e.stopPropagation();
        setCheckingId(monitor._id);
        try {
            const res = await api.post(`/monitors/${monitor._id}/check`);
            await fetchMonitors();
            const status = res.data?.monitor?.status;
            showToast(
                `"${monitor.name}" → ${String(status || "checked").toUpperCase()} (${res.data?.check?.responseTime ?? 0}ms)`,
                status === "down" ? "error" : "success"
            );
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to check monitor"), "error");
        } finally {
            setCheckingId(null);
        }
    };

    const statusStyles = {
        up: { color: "var(--up)", background: "var(--up-bg)" },
        down: { color: "var(--down)", background: "var(--down-bg)" },
        pending: { color: "var(--pending)", background: "var(--pending-bg)" },
    };

    const filtered = monitors.filter((m) => {
        const q = search.toLowerCase().trim();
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
        const matchesType = typeFilter === "all" || (m.checkType || "http") === typeFilter;
        return matchesSearch && matchesStatus && matchesType;
    });

    return (
        <AppShell title="Monitors" subtitle="Manage all HTTP, API, and TCP port monitors" onRefresh={handleManualRefresh} refreshing={refreshing}>
            <div style={{ display: "flex", gap: "10px", marginBottom: "20px", flexWrap: "wrap" }}>
                <input
                    type="text"
                    placeholder="Search by name, URL, or tag..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    style={{
                        flex: "1 1 220px",
                        background: "var(--surface)",
                        border: "1px solid var(--border)",
                        borderRadius: "var(--radius-sm)",
                        padding: "9px 12px",
                        color: "var(--text-primary)",
                        outline: "none",
                    }}
                />
                <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} style={selectStyle}>
                    <option value="all">All statuses</option>
                    <option value="up">Up</option>
                    <option value="down">Down</option>
                    <option value="pending">Pending</option>
                    <option value="paused">Paused</option>
                </select>
                <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} style={selectStyle}>
                    <option value="all">All types</option>
                    <option value="http">HTTP / API</option>
                    <option value="tcp">TCP Port</option>
                </select>
                <Link
                    to="/dashboard"
                    style={{
                        background: "var(--accent)",
                        color: "#fff",
                        borderRadius: "var(--radius-sm)",
                        padding: "9px 16px",
                        fontSize: "13px",
                        fontWeight: 600,
                        display: "inline-flex",
                        alignItems: "center",
                    }}
                >
                    + Add monitor
                </Link>
            </div>

            {loading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading…</p>
            ) : filtered.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)" }}>
                    <p style={{ margin: 0 }}>No monitors match your search.</p>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {filtered.map((monitor) => (
                        <div
                            key={monitor._id}
                            className="card-hover"
                            onClick={() => navigate(`/monitors/${monitor._id}`)}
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
                                cursor: "pointer",
                            }}
                        >
                            <div>
                                <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap", marginBottom: "4px" }}>
                                    <Link
                                        to={`/monitors/${monitor._id}`}
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ fontWeight: 600, color: "var(--text-primary)" }}
                                    >
                                        {monitor.name}
                                    </Link>
                                    <span
                                        style={{
                                            fontSize: "10px",
                                            fontWeight: 700,
                                            padding: "3px 8px",
                                            borderRadius: "20px",
                                            textTransform: "uppercase",
                                            ...(statusStyles[monitor.status] || statusStyles.pending),
                                        }}
                                    >
                                        {monitor.status}
                                    </span>
                                    {monitor.checkType === "tcp" && (
                                        <span style={metaBadge}>TCP :{monitor.port}</span>
                                    )}
                                    {monitor.lastResponseTime != null && (
                                        <span style={metaBadge}>{monitor.lastResponseTime} ms</span>
                                    )}
                                    {!monitor.isActive && (
                                        <span style={{ ...metaBadge, background: "var(--border)" }}>PAUSED</span>
                                    )}
                                    {(monitor.tags || []).map((t) => (
                                        <span key={t} style={{ ...metaBadge, color: "var(--accent)" }}>#{t}</span>
                                    ))}
                                </div>
                                {monitor.checkType === "tcp" ? (
                                    <span style={{ fontSize: "13px", color: "var(--text-secondary)" }}>{monitor.url}:{monitor.port}</span>
                                ) : (
                                    <a
                                        href={monitor.url}
                                        target="_blank"
                                        rel="noreferrer"
                                        onClick={(e) => e.stopPropagation()}
                                        style={{ fontSize: "13px", wordBreak: "break-all" }}
                                    >
                                        {monitor.url}
                                    </a>
                                )}
                            </div>
                            <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                                <button
                                    type="button"
                                    onClick={(e) => handleCheckNow(e, monitor)}
                                    disabled={checkingId === monitor._id}
                                    style={{ ...btnStyle, color: "var(--up)", borderColor: "var(--up)" }}
                                >
                                    {checkingId === monitor._id ? "Checking…" : "▶ Check"}
                                </button>
                                <button type="button" onClick={(e) => handleTogglePause(e, monitor)} style={btnStyle}>
                                    {monitor.isActive ? "Pause" : "Resume"}
                                </button>
                                <button
                                    type="button"
                                    onClick={(e) => handleDelete(e, monitor._id, monitor.name)}
                                    style={{ ...btnStyle, color: "var(--down)" }}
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

const selectStyle = {
    background: "var(--surface)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)",
    padding: "9px 12px",
    color: "var(--text-primary)",
    outline: "none",
};

const btnStyle = {
    background: "transparent",
    border: "1px solid var(--border)",
    color: "var(--text-secondary)",
    borderRadius: "var(--radius-sm)",
    padding: "7px 12px",
    fontSize: "12px",
    fontWeight: 500,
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

export default Monitors;
