import { useState, useEffect, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import api, { getFriendlyApiError } from "../api/axios";
import AppShell from "../components/AppShell";
import { useToast } from "../components/Toast";

function MonitorDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const showToast = useToast();

    const [data, setData] = useState(null);
    const [range, setRange] = useState("24h");
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [checkingNow, setCheckingNow] = useState(false);
    const [maintenances, setMaintenances] = useState([]);
    const [showMaintenanceForm, setShowMaintenanceForm] = useState(false);
    const [maintTitle, setMaintTitle] = useState("");
    const [maintStart, setMaintStart] = useState("");
    const [maintEnd, setMaintEnd] = useState("");
    const [maintSubmitting, setMaintSubmitting] = useState(false);
    const [error, setError] = useState("");

    const fetchStats = useCallback(async () => {
        try {
            const response = await api.get(`/monitors/${id}/stats`, { params: { range } });
            setData(response.data);
            setError("");
        } catch (err) {
            setError(getFriendlyApiError(err, "Failed to load monitor stats."));
        } finally {
            setLoading(false);
        }
    }, [id, range]);

    const fetchMaintenances = useCallback(async () => {
        try {
            const response = await api.get("/maintenance");
            setMaintenances((response.data.maintenances || []).filter((m) => m.monitor?._id === id));
        } catch {
            // ignore silently
        }
    }, [id]);

    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            navigate("/login");
            return;
        }
        fetchStats();
        fetchMaintenances();
        const poll = window.setInterval(fetchStats, 30000);
        return () => window.clearInterval(poll);
    }, [navigate, fetchStats, fetchMaintenances]);

    const handleRefresh = async () => {
        setRefreshing(true);
        await fetchStats();
        setRefreshing(false);
        showToast("Stats refreshed");
    };

    const handleCheckNow = async () => {
        setCheckingNow(true);
        try {
            const res = await api.post(`/monitors/${id}/check`);
            await fetchStats();
            const st = res.data?.monitor?.status;
            showToast(
                `Check complete: ${String(st || "done").toUpperCase()} (${res.data?.check?.responseTime ?? 0}ms)`,
                st === "down" ? "error" : "success"
            );
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to run check"), "error");
        } finally {
            setCheckingNow(false);
        }
    };

    const handleCreateMaintenance = async (e) => {
        e.preventDefault();
        setMaintSubmitting(true);
        try {
            await api.post("/maintenance", {
                monitorId: id,
                title: maintTitle,
                startTime: maintStart,
                endTime: maintEnd,
            });
            setMaintTitle("");
            setMaintStart("");
            setMaintEnd("");
            setShowMaintenanceForm(false);
            fetchMaintenances();
            showToast("Maintenance window scheduled");
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to schedule maintenance"), "error");
        } finally {
            setMaintSubmitting(false);
        }
    };

    const handleDeleteMaintenance = async (maintId) => {
        try {
            await api.delete(`/maintenance/${maintId}`);
            fetchMaintenances();
            showToast("Maintenance window removed");
        } catch {
            showToast("Failed to remove maintenance window", "error");
        }
    };

    const downloadReport = async () => {
        try {
            const response = await api.get(`/monitors/${id}/report`, {
                params: { range },
                responseType: "blob",
            });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement("a");
            link.href = url;
            link.setAttribute("download", `${(data?.monitor?.name || "monitor").replace(/[^a-z0-9]/gi, "_")}_${range}_report.csv`);
            document.body.appendChild(link);
            link.click();
            link.remove();
            window.URL.revokeObjectURL(url);
            showToast("CSV report downloaded");
        } catch {
            showToast("Failed to download report", "error");
        }
    };

    if (loading) {
        return (
            <AppShell title="Monitor Details" subtitle="Loading telemetry…">
                <p style={{ color: "var(--text-secondary)" }}>Loading monitor details…</p>
            </AppShell>
        );
    }

    if (error || !data) {
        return (
            <AppShell title="Monitor Details">
                <p style={{ color: "var(--down)" }}>{error || "Monitor not found."}</p>
                <Link to="/monitors">← Back to monitors</Link>
            </AppShell>
        );
    }

    const { monitor, stats, history, incidents } = data;

    const statusStyles = {
        up: { color: "var(--up)", background: "var(--up-bg)" },
        down: { color: "var(--down)", background: "var(--down-bg)" },
        pending: { color: "var(--pending)", background: "var(--pending-bg)" },
    };

    return (
        <AppShell
            title={monitor.name}
            subtitle={monitor.checkType === "tcp" ? `TCP :${monitor.port} · Every ${monitor.interval} min` : `${monitor.method || "GET"} · Every ${monitor.interval} min`}
            onRefresh={handleRefresh}
            refreshing={refreshing}
        >
            <Link to="/monitors" style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                ← Back to monitors
            </Link>

            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: "16px", margin: "16px 0 18px" }}>
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "8px" }}>
                        <h1 style={{ fontSize: "24px", margin: 0 }}>{monitor.name}</h1>
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "11px",
                                fontWeight: 700,
                                padding: "4px 10px",
                                borderRadius: "20px",
                                textTransform: "uppercase",
                                ...(statusStyles[monitor.currentStatus] || statusStyles.pending),
                            }}
                        >
                            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: (statusStyles[monitor.currentStatus] || statusStyles.pending).color }} />
                            {monitor.currentStatus}
                        </span>
                        {monitor.isPublic && <span style={metaBadge}>Public</span>}
                        {monitor.keyword && <span style={metaBadge}>Keyword: "{monitor.keyword}"</span>}
                        {(monitor.tags || []).map((t) => (
                            <span key={t} style={{ ...metaBadge, color: "var(--accent)" }}>#{t}</span>
                        ))}
                    </div>

                    <a href={monitor.url} target="_blank" rel="noreferrer" style={{ fontSize: "13px", color: "var(--text-secondary)", wordBreak: "break-all" }}>
                        🔗 {monitor.url}{monitor.checkType === "tcp" ? `:${monitor.port}` : ""}
                    </a>

                    <div style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "6px" }}>
                        {monitor.lastChecked
                            ? `Last checked: ${new Date(monitor.lastChecked).toLocaleString()}`
                            : "Not checked yet"}
                        {monitor.lastError && (
                            <span style={{ color: "var(--down)", marginLeft: "12px" }}>Error: {monitor.lastError}</span>
                        )}
                    </div>
                </div>

                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", alignItems: "center" }}>
                    {["24h", "7d", "30d"].map((r) => (
                        <button
                            key={r}
                            type="button"
                            onClick={() => setRange(r)}
                            style={{
                                padding: "7px 12px",
                                borderRadius: "var(--radius-sm)",
                                border: range === r ? "1px solid var(--accent)" : "1px solid var(--border)",
                                background: range === r ? "var(--accent)" : "var(--surface)",
                                color: range === r ? "#fff" : "var(--text-secondary)",
                                fontSize: "12px",
                                fontWeight: 600,
                            }}
                        >
                            {r}
                        </button>
                    ))}
                    <button
                        type="button"
                        onClick={handleCheckNow}
                        disabled={checkingNow}
                        style={{
                            background: "var(--up)",
                            color: "#0a0c12",
                            border: "none",
                            borderRadius: "var(--radius-sm)",
                            padding: "8px 14px",
                            fontSize: "12px",
                            fontWeight: 700,
                        }}
                    >
                        {checkingNow ? "Checking…" : "▶ Check now"}
                    </button>
                    <button
                        type="button"
                        onClick={downloadReport}
                        style={{
                            background: "var(--surface)",
                            border: "1px solid var(--border)",
                            color: "var(--text-primary)",
                            borderRadius: "var(--radius-sm)",
                            padding: "8px 14px",
                            fontSize: "12px",
                            fontWeight: 500,
                        }}
                    >
                        ↓ CSV ({range})
                    </button>
                </div>
            </div>

            {monitor.notes && (
                <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "12px 16px", marginBottom: "20px", fontSize: "13px", color: "var(--text-secondary)" }}>
                    <strong style={{ color: "var(--text-primary)" }}>Notes:</strong> {monitor.notes}
                </div>
            )}

            {/* STATS */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))", gap: "12px", marginBottom: "26px" }}>
                <StatCard label={`Uptime (${range})`} value={stats.uptimePercentage !== null ? `${stats.uptimePercentage}%` : "—"} color="var(--up)" />
                <StatCard label="Avg latency" value={stats.avgResponseTime !== null ? `${stats.avgResponseTime}ms` : "—"} />
                <StatCard label="p95 latency" value={stats.p95ResponseTime !== null ? `${stats.p95ResponseTime}ms` : "—"} color="var(--accent)" />
                <StatCard label="Min / Max" value={stats.minResponseTime !== null ? `${stats.minResponseTime} / ${stats.maxResponseTime}ms` : "—"} />
                <StatCard label="Total checks" value={stats.totalChecks} />
                <StatCard label="Down events" value={stats.downChecks} color={stats.downChecks > 0 ? "var(--down)" : undefined} />
            </div>

            {/* RESPONSE CHART */}
            <h3 style={{ fontSize: "15px", marginBottom: "12px" }}>Response time ({range})</h3>
            <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px", marginBottom: "28px" }}>
                {history.length === 0 ? (
                    <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: 0 }}>No checks recorded in this period. Click "Check now" to run one immediately.</p>
                ) : (
                    <ResponseChart history={history} />
                )}
            </div>

            {/* MAINTENANCE */}
            <div style={{ marginBottom: "28px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "12px" }}>
                    <h3 style={{ fontSize: "15px" }}>Maintenance windows</h3>
                    <button
                        type="button"
                        onClick={() => setShowMaintenanceForm(!showMaintenanceForm)}
                        style={{ background: "transparent", border: "none", color: "var(--accent)", fontSize: "12px", fontWeight: 600 }}
                    >
                        {showMaintenanceForm ? "Cancel" : "+ Schedule maintenance"}
                    </button>
                </div>

                {showMaintenanceForm && (
                    <form onSubmit={handleCreateMaintenance} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "16px", marginBottom: "12px", display: "grid", gap: "10px" }}>
                        <input type="text" placeholder="Title (e.g. Server upgrade)" value={maintTitle} onChange={(e) => setMaintTitle(e.target.value)} required style={inputStyle} />
                        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
                            <div>
                                <label style={{ fontSize: "11px", color: "var(--text-secondary)", display: "block", marginBottom: "4px" }}>Start</label>
                                <input type="datetime-local" value={maintStart} onChange={(e) => setMaintStart(e.target.value)} required style={inputStyle} />
                            </div>
                            <div>
                                <label style={{ fontSize: "11px", color: "var(--text-secondary)", display: "block", marginBottom: "4px" }}>End</label>
                                <input type="datetime-local" value={maintEnd} onChange={(e) => setMaintEnd(e.target.value)} required style={inputStyle} />
                            </div>
                        </div>
                        <button type="submit" disabled={maintSubmitting} style={{ background: "var(--accent)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", padding: "9px", fontWeight: 600 }}>
                            {maintSubmitting ? "Scheduling…" : "Schedule"}
                        </button>
                    </form>
                )}

                {maintenances.length === 0 ? (
                    <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>No maintenance windows scheduled.</p>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {maintenances.map((m) => (
                            <div key={m._id} style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px" }}>
                                <div>
                                    <div style={{ fontWeight: 500 }}>{m.title}</div>
                                    <div style={{ color: "var(--text-secondary)", fontSize: "12px" }}>
                                        {new Date(m.startTime).toLocaleString()} → {new Date(m.endTime).toLocaleString()}
                                    </div>
                                </div>
                                <button type="button" onClick={() => handleDeleteMaintenance(m._id)} style={{ background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "16px" }}>×</button>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* INCIDENTS */}
            <h3 style={{ fontSize: "15px", marginBottom: "12px" }}>Incident history ({range})</h3>
            <div style={{ marginBottom: "28px" }}>
                {incidents.length === 0 ? (
                    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "16px", color: "var(--text-muted)", fontSize: "13px" }}>
                        No incidents in the selected period.
                    </div>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        {incidents.map((inc, i) => (
                            <div key={i} style={{ background: "var(--down-bg)", border: "1px solid var(--down)", borderRadius: "var(--radius)", padding: "12px 16px", display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "13px", flexWrap: "wrap", gap: "8px" }}>
                                <span style={{ color: "var(--down)", fontWeight: 500 }}>
                                    Down from {new Date(inc.start).toLocaleString()} to {new Date(inc.end).toLocaleString()}
                                </span>
                                <span style={{ color: "var(--text-secondary)" }}>{inc.durationMinutes} min</span>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* RECENT CHECKS */}
            <h3 style={{ fontSize: "15px", marginBottom: "12px" }}>Recent checks</h3>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {history.slice().reverse().slice(0, 25).map((check) => (
                    <div key={check._id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "10px 16px", fontSize: "13px" }}>
                        <span style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                            <span style={{ width: "8px", height: "8px", borderRadius: "50%", background: check.status === "up" ? "var(--up)" : "var(--down)" }} />
                            {new Date(check.checkedAt).toLocaleString()}
                        </span>
                        <span style={{ color: "var(--text-secondary)", fontFamily: "JetBrains Mono, monospace", fontSize: "12px" }}>
                            {check.statusCode != null ? `HTTP ${check.statusCode}` : check.status.toUpperCase()} · {check.responseTime}ms
                        </span>
                    </div>
                ))}
            </div>
        </AppShell>
    );
}

function StatCard({ label, value, color }) {
    return (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "15px" }}>
            <div style={{ fontSize: "11px", color: "var(--text-secondary)", marginBottom: "6px" }}>{label}</div>
            <div style={{ fontSize: "20px", fontWeight: 700, color: color || "var(--text-primary)" }}>{value}</div>
        </div>
    );
}

function ResponseChart({ history }) {
    const upChecks = history.filter((h) => h.responseTime != null);
    const max = Math.max(...upChecks.map((h) => h.responseTime), 100);

    return (
        <div style={{ display: "flex", alignItems: "flex-end", gap: "3px", height: "145px" }}>
            {history.map((check) => {
                const heightPct = check.status === "up" ? Math.max((check.responseTime / max) * 100, 4) : 100;
                return (
                    <div
                        key={check._id}
                        title={`${check.status.toUpperCase()} · ${check.responseTime}ms · ${new Date(check.checkedAt).toLocaleString()}`}
                        style={{
                            flex: 1,
                            height: `${heightPct}%`,
                            background: check.status === "up" ? "var(--up)" : "var(--down)",
                            borderRadius: "2px",
                            minWidth: "4px",
                            opacity: 0.9,
                        }}
                    />
                );
            })}
        </div>
    );
}

const inputStyle = {
    width: "100%",
    background: "var(--bg)",
    border: "1px solid var(--border)",
    borderRadius: "var(--radius-sm)",
    padding: "9px 12px",
    color: "var(--text-primary)",
    outline: "none",
    fontSize: "13px",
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

export default MonitorDetail;
