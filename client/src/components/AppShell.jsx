import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Logo from "./Logo";
import { getTheme, setTheme } from "../utils/theme";

function AppShell({ children, title = "Monitor Overview", subtitle = "Website, API & server monitoring", onRefresh, refreshing }) {
    const location = useLocation();
    const navigate = useNavigate();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [theme, setThemeState] = useState(getTheme());

    const user = JSON.parse(localStorage.getItem("user") || "{}");
    const userId = user.id || user._id;

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        localStorage.removeItem("monitorx_team_id");
        navigate("/login");
    };

    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        setThemeState(next);
    };

    const isActive = (path) => location.pathname === path || location.pathname.startsWith(`${path}/`);

    return (
        <div style={{ display: "flex", minHeight: "100vh", background: "var(--bg)" }}>
            {/* Mobile backdrop */}
            <div
                className={`sidebar-backdrop ${mobileOpen ? "open" : ""}`}
                onClick={() => setMobileOpen(false)}
            />

            <aside className={`app-sidebar ${mobileOpen ? "open" : ""}`}>
                <div
                    style={{
                        padding: "8px 10px 22px",
                        borderBottom: "1px solid var(--border)",
                        marginBottom: "18px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                    }}
                >
                    <Link to="/dashboard" style={{ color: "var(--text-primary)" }} onClick={() => setMobileOpen(false)}>
                        <Logo size={28} textSize={18} />
                    </Link>
                </div>

                <div
                    style={{
                        padding: "0 10px 8px",
                        fontSize: "10px",
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        textTransform: "uppercase",
                        letterSpacing: "0.08em",
                    }}
                >
                    Monitoring
                </div>

                <nav style={{ display: "flex", flexDirection: "column", gap: "3px", flex: 1, overflowY: "auto" }}>
                    <NavItem to="/dashboard" label="Dashboard" icon="▦" active={location.pathname === "/dashboard"} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/monitors" label="Monitors" icon="◉" active={isActive("/monitors")} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/synthetic-transactions" label="Synthetic Flows" icon="⇄" active={isActive("/synthetic-transactions")} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/servers" label="Servers" icon="🖥" active={isActive("/servers")} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/incidents" label="Incidents" icon="⚠" active={isActive("/incidents")} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/reports" label="Reports" icon="▤" active={isActive("/reports")} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/logs" label="Logs" icon="📋" active={isActive("/logs")} onNavigate={() => setMobileOpen(false)} />

                    <div style={{ height: "1px", background: "var(--border)", margin: "12px 10px" }} />

                    <div
                        style={{
                            padding: "0 10px 6px",
                            fontSize: "10px",
                            fontWeight: 600,
                            color: "var(--text-muted)",
                            textTransform: "uppercase",
                            letterSpacing: "0.08em",
                        }}
                    >
                        Workspace
                    </div>

                    <NavItem to="/teams" label="Teams" icon="👥" active={isActive("/teams")} onNavigate={() => setMobileOpen(false)} />
                    <NavItem to="/invitations" label="Invitations" icon="✉" active={isActive("/invitations")} onNavigate={() => setMobileOpen(false)} />
                    {userId && (
                        <NavItem to={`/status/${userId}`} label="Status Page" icon="🌐" active={false} onNavigate={() => setMobileOpen(false)} />
                    )}
                    <NavItem to="/settings" label="Settings" icon="⚙" active={isActive("/settings")} onNavigate={() => setMobileOpen(false)} />
                </nav>

                <div style={{ borderTop: "1px solid var(--border)", paddingTop: "14px", marginTop: "10px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px", padding: "6px" }}>
                        <div
                            style={{
                                width: "34px",
                                height: "34px",
                                borderRadius: "50%",
                                background: "linear-gradient(135deg, var(--accent), var(--up))",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "13px",
                                fontWeight: 700,
                                color: "#fff",
                                flexShrink: 0,
                            }}
                        >
                            {(user.name || "?")[0]?.toUpperCase()}
                        </div>

                        <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                                style={{
                                    fontSize: "12px",
                                    fontWeight: 600,
                                    color: "var(--text-primary)",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {user.name || "User"}
                            </div>
                            <div
                                style={{
                                    fontSize: "10px",
                                    color: "var(--text-muted)",
                                    marginTop: "2px",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {user.email || "MonitorX User"}
                            </div>
                        </div>

                        <button
                            onClick={handleLogout}
                            title="Log out"
                            aria-label="Log out"
                            style={{
                                background: "transparent",
                                border: "1px solid var(--border)",
                                color: "var(--text-muted)",
                                borderRadius: "var(--radius-sm)",
                                width: "30px",
                                height: "30px",
                                fontSize: "14px",
                                flexShrink: 0,
                            }}
                        >
                            ⏻
                        </button>
                    </div>
                </div>
            </aside>

            <main className="app-main">
                <header
                    style={{
                        height: "64px",
                        background: "var(--surface)",
                        borderBottom: "1px solid var(--border)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "0 24px",
                        position: "sticky",
                        top: 0,
                        zIndex: 10,
                        gap: "12px",
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: "12px", minWidth: 0 }}>
                        <button
                            type="button"
                            className="mobile-menu-btn"
                            onClick={() => setMobileOpen(!mobileOpen)}
                            aria-label="Toggle navigation menu"
                            style={{
                                background: "var(--bg)",
                                border: "1px solid var(--border)",
                                color: "var(--text-primary)",
                                borderRadius: "var(--radius-sm)",
                                width: "34px",
                                height: "34px",
                                alignItems: "center",
                                justifyContent: "center",
                                fontSize: "16px",
                            }}
                        >
                            ☰
                        </button>
                        <div style={{ minWidth: 0 }}>
                            <div
                                style={{
                                    fontSize: "14px",
                                    fontWeight: 600,
                                    color: "var(--text-primary)",
                                    overflow: "hidden",
                                    textOverflow: "ellipsis",
                                    whiteSpace: "nowrap",
                                }}
                            >
                                {title}
                            </div>
                            <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "2px" }}>
                                {subtitle}
                            </div>
                        </div>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: "10px", flexShrink: 0 }}>
                        {onRefresh && (
                            <button
                                onClick={onRefresh}
                                disabled={refreshing}
                                title="Refresh data"
                                style={{
                                    display: "inline-flex",
                                    alignItems: "center",
                                    gap: "6px",
                                    background: "var(--bg)",
                                    border: "1px solid var(--border)",
                                    color: "var(--text-secondary)",
                                    borderRadius: "20px",
                                    padding: "6px 12px",
                                    fontSize: "12px",
                                }}
                            >
                                <span className={refreshing ? "spin" : ""}>↻</span>
                                {refreshing ? "Refreshing…" : "Refresh"}
                            </button>
                        )}

                        <button
                            type="button"
                            onClick={toggleTheme}
                            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                            aria-label="Toggle color theme"
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                justifyContent: "center",
                                width: "32px",
                                height: "32px",
                                borderRadius: "50%",
                                background: "var(--bg)",
                                border: "1px solid var(--border)",
                                color: "var(--text-secondary)",
                                fontSize: "14px",
                            }}
                        >
                            {theme === "dark" ? "☀" : "🌙"}
                        </button>

                        <div
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: "6px",
                                fontSize: "11px",
                                color: "var(--text-secondary)",
                                padding: "6px 10px",
                                border: "1px solid var(--border)",
                                borderRadius: "20px",
                            }}
                        >
                            <span style={{ width: "7px", height: "7px", borderRadius: "50%", background: "var(--up)", animation: "pulse 2s ease-in-out infinite" }} />
                            Live
                        </div>
                    </div>
                </header>

                <div className="fade-in" style={{ maxWidth: "1220px", margin: "0 auto", padding: "28px 24px" }}>
                    {children}
                </div>
            </main>
        </div>
    );
}

function NavItem({ to, label, icon, active, onNavigate }) {
    return (
        <Link
            to={to}
            onClick={onNavigate}
            style={{
                display: "flex",
                alignItems: "center",
                gap: "11px",
                padding: "9px 12px",
                borderRadius: "8px",
                fontSize: "13px",
                fontWeight: active ? 600 : 500,
                color: active ? "var(--text-primary)" : "var(--text-secondary)",
                background: active ? "var(--surface-2)" : "transparent",
                border: active ? "1px solid var(--border)" : "1px solid transparent",
                textDecoration: "none",
                transition: "all 0.15s ease",
            }}
        >
            <span style={{ width: "18px", textAlign: "center", fontSize: "14px" }}>{icon}</span>
            <span>{label}</span>
        </Link>
    );
}

export default AppShell;
