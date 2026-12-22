import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import api from "../api/axios";
import AppShell from "../components/AppShell";
import { useToast } from "../components/Toast";

function Incidents() {
    const [incidents, setIncidents] = useState([]);
    const [loading, setLoading] = useState(true);
    const [range, setRange] = useState("24h");
    const navigate = useNavigate();
    const showToast = useToast();
    const [refreshing, setRefreshing] = useState(false);

    const fetchIncidents = async () => {
        try {
            const response = await api.get("/monitors/incidents/all", { params: { range } });
            setIncidents(response.data.incidents || []);
        } catch {
            showToast("Failed to load incidents", "error");
        } finally {
            setLoading(false);
        }
    };
    const handleManualRefresh = async () => {
        setRefreshing(true);
        await fetchIncidents();
        setRefreshing(false);
        showToast("Refreshed");
    };
    useEffect(() => {
        const token = localStorage.getItem("token");
        if (!token) {
            navigate("/login");
            return;
        }
        fetchIncidents();
        const poll = window.setInterval(fetchIncidents, 30000);
        return () => window.clearInterval(poll);
    }, [range]);

    return (
        <AppShell title="Incidents" subtitle="Track downtime events across your monitors" onRefresh={handleManualRefresh} refreshing={refreshing}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px", marginBottom: "20px" }}>
                <p style={{ color: "var(--text-secondary)", fontSize: "13px", margin: 0 }}>
                    All downtime events across your monitors in the last {range}.
                </p>
                <div style={{ display: "flex", gap: "6px" }}>
                    {["24h", "7d", "30d"].map((r) => (
                        <button
                            key={r}
                            type="button"
                            onClick={() => setRange(r)}
                            style={{
                                padding: "6px 12px",
                                borderRadius: "20px",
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
                </div>
            </div>

            {loading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading…</p>
            ) : incidents.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
                    <p>No incidents in the last 24 hours. Everything's healthy.</p>
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    {incidents.map((inc, i) => (
                        <div
                            key={i}
                            style={{
                                background: "var(--down-bg)",
                                border: "1px solid var(--down)",
                                borderRadius: "var(--radius)",
                                padding: "14px 18px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                            }}
                        >
                            <div>
                                <Link
                                    to={`/monitors/${inc.monitorId}`}
                                    style={{ fontWeight: 500, color: "var(--text-primary)", fontSize: "14px" }}
                                >
                                    {inc.monitorName}
                                </Link>
                                {inc.ongoing && (
                                    <span
                                        style={{
                                            marginLeft: "8px",
                                            fontSize: "10px",
                                            fontWeight: 600,
                                            padding: "2px 7px",
                                            borderRadius: "20px",
                                            background: "var(--down)",
                                            color: "#fff",
                                            textTransform: "uppercase",
                                        }}
                                    >
                                        Ongoing
                                    </span>
                                )}
                                <div style={{ fontSize: "12px", color: "var(--text-secondary)", marginTop: "4px" }}>
                                    {inc.monitorUrl}
                                </div>
                                <div style={{ fontSize: "12px", color: "var(--down)", marginTop: "4px" }}>
                                    {new Date(inc.start).toLocaleString()} → {new Date(inc.end).toLocaleString()}
                                </div>
                            </div>
                            <div style={{ fontSize: "13px", color: "var(--text-secondary)", fontWeight: 500 }}>
                                {inc.durationMinutes} min
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </AppShell>
    );
}

export default Incidents;