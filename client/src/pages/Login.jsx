import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import api, { checkApiHealth, getFriendlyApiError } from "../api/axios";
import Logo from "../components/Logo";
import AnimatedBackground from "../components/AnimatedBackground";
import { getTheme, setTheme } from "../utils/theme";
import { useToast } from "../components/Toast";

function Login() {
    const savedEmail = localStorage.getItem("monitorx_remember_email") || "";
    const [email, setEmail] = useState(savedEmail);
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [rememberEmail, setRememberEmail] = useState(Boolean(savedEmail));
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);
    const [theme, setThemeState] = useState(getTheme());
    const [apiStatus, setApiStatus] = useState({ checking: true, ok: null, message: "Checking API…" });

    const navigate = useNavigate();
    const showToast = useToast();

    useEffect(() => {
        let active = true;
        checkApiHealth().then((res) => {
            if (!active) return;
            setApiStatus({
                checking: false,
                ok: res.ok,
                message: res.ok ? "API connected" : res.message || "API unavailable",
            });
        });
        return () => {
            active = false;
        };
    }, []);

    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        setThemeState(next);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");
        setLoading(true);

        try {
            const response = await api.post("/auth/login", {
                email: email.trim().toLowerCase(),
                password,
            });

            if (rememberEmail) {
                localStorage.setItem("monitorx_remember_email", email.trim().toLowerCase());
            } else {
                localStorage.removeItem("monitorx_remember_email");
            }

            localStorage.setItem("token", response.data.token);
            localStorage.setItem("user", JSON.stringify(response.data.user));
            showToast?.(`Welcome back, ${response.data.user.name || "user"}`);
            navigate("/dashboard");
        } catch (err) {
            setError(getFriendlyApiError(err, "Invalid email or password."));
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={pageWrap}>
            <AnimatedBackground />

            <div className="auth-card fade-in">
                {/* ================= LEFT SIDE ================= */}
                <div className="auth-welcome" style={welcomePanel}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Logo size={30} textSize={19} />
                        <ApiStatusBadge status={apiStatus} />
                    </div>

                    <div style={welcomeContent}>
                        <div style={eyebrow}>WEBSITE MONITORING</div>

                        <h1 style={welcomeTitle}>
                            Keep your websites
                            <br />
                            <span style={{ color: "var(--accent)" }}>healthy & online.</span>
                        </h1>

                        <p style={welcomeText}>
                            Monitor uptime, response time, synthetic transactions, server metrics,
                            and incidents from one streamlined dashboard.
                        </p>

                        <div style={featureList}>
                            <Feature
                                icon="●"
                                title="Real-time monitoring"
                                text="Instant checks for HTTP endpoints, APIs, and TCP ports."
                            />
                            <Feature
                                icon="◷"
                                title="Performance tracking"
                                text="Min/Avg/Max/p95 latency charts and CSV history exports."
                            />
                            <Feature
                                icon="⚠"
                                title="Smart alerts"
                                text="Threshold-based emails and scheduled maintenance windows."
                            />
                        </div>
                    </div>

                    <div style={footerRow}>
                        <span style={copyright}>© 2026 MonitorX</span>
                        <span style={copyright}>Uptime · Synthetic · Servers</span>
                    </div>
                </div>

                {/* ================= LOGIN CARD ================= */}
                <div style={loginPanel}>
                    <div className="auth-mobile-logo">
                        <Logo size={26} textSize={17} />
                        <ApiStatusBadge status={apiStatus} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "24px", gap: "10px" }}>
                        <div>
                            <h2 style={heading}>Welcome back</h2>
                            <p style={subheading}>Sign in to your MonitorX account</p>
                        </div>
                        <button
                            type="button"
                            onClick={toggleTheme}
                            title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
                            aria-label="Toggle theme"
                            style={themeBtn}
                        >
                            {theme === "dark" ? "☀" : "🌙"}
                        </button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        {/* Email */}
                        <div style={field}>
                            <label style={label} htmlFor="login-email">Email address</label>
                            <input
                                id="login-email"
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@example.com"
                                autoComplete="email"
                                required
                                style={input}
                            />
                        </div>

                        {/* Password */}
                        <div style={field}>
                            <label style={label} htmlFor="login-password">Password</label>
                            <div style={{ position: "relative" }}>
                                <input
                                    id="login-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    required
                                    style={{ ...input, paddingRight: "58px" }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    style={pwToggle}
                                >
                                    {showPassword ? "Hide" : "Show"}
                                </button>
                            </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "18px" }}>
                            <label style={checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={rememberEmail}
                                    onChange={(e) => setRememberEmail(e.target.checked)}
                                    style={{ accentColor: "var(--accent)", margin: 0 }}
                                />
                                <span>Remember my email</span>
                            </label>
                        </div>

                        {/* Error */}
                        {error && (
                            <div style={errorBox} role="alert">
                                <span style={errorIcon}>!</span>
                                <span style={{ lineHeight: 1.4 }}>{error}</span>
                            </div>
                        )}

                        {/* Submit */}
                        <button type="submit" disabled={loading} style={submitBtn}>
                            {loading ? (
                                <>
                                    <span className="spin">⟳</span>
                                    Signing in...
                                </>
                            ) : (
                                <>
                                    Sign in
                                    <span style={arrow}>→</span>
                                </>
                            )}
                        </button>
                    </form>

                    <div style={divider}>
                        <span style={dividerLine} />
                        <small style={dividerText}>OR</small>
                        <span style={dividerLine} />
                    </div>

                    <p style={registerText}>
                        Don't have an account?{" "}
                        <Link to="/register" style={registerLink}>
                            Create an account
                        </Link>
                    </p>

                    <p style={securityText}>
                        🔒 Your connection is secured with JWT authentication
                    </p>
                </div>
            </div>
        </div>
    );
}

function ApiStatusBadge({ status }) {
    const color = status.checking
        ? "var(--pending)"
        : status.ok
            ? "var(--up)"
            : "var(--down)";
    return (
        <span
            title={status.message}
            style={{
                display: "inline-flex",
                alignItems: "center",
                gap: "6px",
                fontSize: "11px",
                color: "var(--text-secondary)",
                padding: "4px 10px",
                borderRadius: "20px",
                border: "1px solid var(--border)",
                background: "var(--bg)",
                whiteSpace: "nowrap",
            }}
        >
            <span style={{ width: "6px", height: "6px", borderRadius: "50%", background: color }} />
            {status.message}
        </span>
    );
}

function Feature({ icon, title, text }) {
    return (
        <div style={feature}>
            <div style={featureIcon}>{icon}</div>
            <div>
                <div style={featureTitle}>{title}</div>
                <div style={featureText}>{text}</div>
            </div>
        </div>
    );
}

const pageWrap = {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    position: "relative",
    overflowX: "hidden",
};

const welcomePanel = {
    padding: "38px 40px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "space-between",
    gap: "32px",
    background: "linear-gradient(145deg, var(--surface), var(--surface-2))",
    borderRight: "1px solid var(--border)",
};

const welcomeContent = { maxWidth: "430px" };
const eyebrow = { fontSize: "10px", fontWeight: 700, letterSpacing: "0.14em", color: "var(--accent)", marginBottom: "14px" };
const welcomeTitle = { fontSize: "38px", lineHeight: 1.12, letterSpacing: "-0.025em", margin: 0, fontWeight: 700 };
const welcomeText = { color: "var(--text-secondary)", fontSize: "14px", lineHeight: 1.65, marginTop: "16px", maxWidth: "390px" };
const featureList = { display: "flex", flexDirection: "column", gap: "16px", marginTop: "32px" };
const feature = { display: "flex", alignItems: "flex-start", gap: "12px" };
const featureIcon = { width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--surface)", border: "1px solid var(--border)", color: "var(--accent)", fontSize: "11px", flexShrink: 0 };
const featureTitle = { fontSize: "13px", fontWeight: 600, color: "var(--text-primary)" };
const featureText = { fontSize: "12px", color: "var(--text-muted)", marginTop: "3px", lineHeight: 1.45 };
const footerRow = { display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "16px", borderTop: "1px solid var(--border)" };
const copyright = { fontSize: "11px", color: "var(--text-muted)" };
const loginPanel = { padding: "40px 38px", display: "flex", flexDirection: "column", justifyContent: "center", background: "var(--surface)" };
const themeBtn = { width: "32px", height: "32px", borderRadius: "8px", border: "1px solid var(--border)", background: "var(--bg)", color: "var(--text-secondary)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "14px", flexShrink: 0 };
const heading = { fontSize: "24px", margin: 0, fontWeight: 700, letterSpacing: "-0.02em" };
const subheading = { fontSize: "13px", color: "var(--text-secondary)", marginTop: "6px", marginBottom: 0 };
const field = { marginBottom: "15px" };
const label = { display: "block", fontSize: "12px", fontWeight: 600, color: "var(--text-secondary)", marginBottom: "6px" };
const input = { width: "100%", background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "8px", padding: "11px 13px", color: "var(--text-primary)", outline: "none", fontSize: "13px" };
const pwToggle = { position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", color: "var(--text-muted)", fontSize: "11px", fontWeight: 600, padding: "4px 6px" };
const checkboxLabel = { display: "flex", alignItems: "center", gap: "8px", fontSize: "12px", color: "var(--text-secondary)", cursor: "pointer" };
const errorBox = { display: "flex", alignItems: "center", gap: "9px", background: "var(--down-bg)", color: "var(--down)", border: "1px solid var(--down)", padding: "10px 12px", borderRadius: "8px", fontSize: "12px", marginBottom: "14px" };
const errorIcon = { width: "18px", height: "18px", borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--down)", color: "#fff", fontSize: "11px", fontWeight: 700, flexShrink: 0 };
const submitBtn = { width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: "8px", padding: "12px", fontSize: "13px", fontWeight: 600 };
const arrow = { fontSize: "15px", lineHeight: 1 };
const divider = { display: "flex", alignItems: "center", gap: "12px", margin: "22px 0 18px" };
const dividerLine = { flex: 1, height: "1px", background: "var(--border)", display: "block" };
const dividerText = { fontSize: "11px", color: "var(--text-muted)", letterSpacing: "0.06em" };
const registerText = { textAlign: "center", fontSize: "13px", color: "var(--text-secondary)", margin: 0 };
const registerLink = { color: "var(--accent)", fontWeight: 600, textDecoration: "none" };
const securityText = { textAlign: "center", fontSize: "11px", color: "var(--text-muted)", marginTop: "20px", marginBottom: 0 };

export default Login;
