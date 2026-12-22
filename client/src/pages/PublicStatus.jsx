import { useState, useEffect, useCallback } from "react";
import { useParams } from "react-router-dom";
import api from "../api/axios";
import Logo from "../components/Logo";
import { getTheme, setTheme } from "../utils/theme";

function PublicStatus() {
    const { userId } = useParams();
    const [monitors, setMonitors] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [lastUpdated, setLastUpdated] = useState(null);
    const [theme, setThemeState] = useState(getTheme());

    const fetchStatus = useCallback(() => {
        api.get(`/monitors/public/${userId}`)
            .then((res) => {
                setMonitors(res.data.monitors || []);
                setError(false);
                setLastUpdated(new Date());
            })
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, [userId]);

    useEffect(() => {
        fetchStatus();
        const poll = window.setInterval(fetchStatus, 30000);
        return () => window.clearInterval(poll);
    }, [fetchStatus]);

    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        setThemeState(next);
    };

    const statusStyles = {
        up: { color: "var(--up)", background: "var(--up-bg)" },
        down: { color: "var(--down)", background: "var(--down-bg)" },
        pending: { color: "var(--pending)", background: "var(--pending-bg)" },
    };

    const allUp = monitors.length > 0 && monitors.every((m) => m.status === "up");

    return (
        <div style={{ minHeight: "100vh", background: "var(--bg)", padding: "56px 20px" }}>
            <div style={{ maxWidth: "660px", margin: "0 auto" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "30px" }}>
                    <Logo size={28} textSize={18} />
                    <div style={{ display: "flex", gap: "8px" }}>
                        <button
                            type="button"
                            onClick={fetchStatus}
                            style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", borderRadius: "8px", padding: "6px 12px", fontSize: "12px" }}
                        >
                            ↻ Refresh
                        </button>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            aria-label="Toggle theme"
                            style={{ background: "var(--surface)", border: "1px solid var(--border)", color: "var(--text-secondary)", borderRadius: "8px", width: "32px", height: "32px", fontSize: "14px" }}
                        >
                            {theme === "dark" ? "☀" : "🌙"}
                        </button>
                    </div>
                </div>

                {loading ? (
                    <p style={{ color: "var(--text-secondary)" }}>Loading service status…</p>
                ) : error ? (
                    <div style={{ background: "var(--down-bg)", border: "1px solid var(--down)", borderRadius: "var(--radius)", padding: "16px 20px", color: "var(--down)" }}>
                        Could not load status page. The backend API may be unavailable.
                    </div>
                ) : monitors.length === 0 ? (
                    <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "40px 20px", textAlign: "center", color: "var(--text-muted)" }}>
                        No public monitors configured yet.
                    </div>
                ) : (
                    <>
                        <div
                            style={{
                                background: allUp ? "var(--up-bg)" : "var(--down-bg)",
                                border: `1px solid ${allUp ? "var(--up)" : "var(--down)"}`,
                                borderRadius: "var(--radius)",
                                padding: "16px 20px",
                                marginBottom: "22px",
                                color: allUp ? "var(--up)" : "var(--down)",
                                fontWeight: 600,
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "8px",
                            }}
                        >
                            <span>{allUp ? "✓ All systems operational" : "⚠ Some systems are experiencing issues"}</span>
                            <span style={{ fontSize: "12px", opacity: 0.85 }}>
                                {monitors.filter((m) => m.status === "up").length}/{monitors.length} up
                            </span>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                            {monitors.map((m) => (
                                <div
                                    key={m._id}
                                    style={{
                                        background: "var(--surface)",
                                        border: "1px solid var(--border)",
                                        borderRadius: "var(--radius)",
                                        padding: "16px 20px",
                                        display: "flex",
                                        justifyContent: "space-between",
                                        alignItems: "center",
                                        gap: "12px",
                                    }}
                                >
                                    <div>
                                        <div style={{ fontWeight: 600, fontSize: "14px" }}>{m.name}</div>
                                        <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "4px", display: "flex", gap: "10px", flexWrap: "wrap" }}>
                                            {m.lastResponseTime != null && <span>{m.lastResponseTime} ms</span>}
                                            {m.lastChecked && <span>Checked {new Date(m.lastChecked).toLocaleTimeString()}</span>}
                                        </div>
                                    </div>
                                    <span
                                        style={{
                                            fontSize: "11px",
                                            fontWeight: 700,
                                            padding: "4px 10px",
                                            borderRadius: "20px",
                                            textTransform: "uppercase",
                                            ...(statusStyles[m.status] || statusStyles.pending),
                                        }}
                                    >
                                        {m.status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </>
                )}

                <p style={{ marginTop: "36px", fontSize: "12px", color: "var(--text-muted)", textAlign: "center" }}>
                    {lastUpdated ? `Updated ${lastUpdated.toLocaleTimeString()} · ` : ""}Powered by Monitor X
                </p>
            </div>
        </div>
    );
}

export default PublicStatus;
