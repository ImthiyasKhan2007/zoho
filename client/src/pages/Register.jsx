import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import api, { checkApiHealth, getFriendlyApiError } from "../api/axios";
import Logo from "../components/Logo";
import AnimatedBackground from "../components/AnimatedBackground";
import { getTheme, setTheme } from "../utils/theme";
import { useToast } from "../components/Toast";

function getPasswordStrength(pw) {
    if (!pw) return { score: 0, label: "", color: "var(--border)" };
    let score = 0;
    if (pw.length >= 6) score += 1;
    if (pw.length >= 8) score += 1;
    if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score += 1;
    if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) score += 1;
    if (score <= 1) return { score: 1, label: "Weak", color: "var(--down)" };
    if (score === 2) return { score: 2, label: "Fair", color: "var(--pending)" };
    if (score === 3) return { score: 3, label: "Good", color: "var(--accent)" };
    return { score: 4, label: "Strong", color: "var(--up)" };
}

function Register() {
    const [name, setName] = useState("");
    const [email, setEmail] = useState("");
    const [teamName, setTeamName] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirm, setShowConfirm] = useState(false);
    const [showWorkspaceOption, setShowWorkspaceOption] = useState(false);
    const [autoSignIn, setAutoSignIn] = useState(true);
    const [acceptedTerms, setAcceptedTerms] = useState(true);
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

    const strength = getPasswordStrength(password);
    const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (name.trim().length < 2) {
            setError("Please enter your full name (at least 2 characters).");
            return;
        }
        if (password.length < 6) {
            setError("Password must be at least 6 characters long.");
            return;
        }
        if (password !== confirmPassword) {
            setError("Passwords do not match. Please check and try again.");
            return;
        }
        if (!acceptedTerms) {
            setError("Please accept the terms to create your account.");
            return;
        }

        setLoading(true);

        try {
            const response = await api.post("/auth/register", {
                name: name.trim(),
                email: email.trim().toLowerCase(),
                password,
                teamName: teamName.trim() || undefined,
            });

            if (autoSignIn && response.data?.token && response.data?.user) {
                localStorage.setItem("token", response.data.token);
                localStorage.setItem("user", JSON.stringify(response.data.user));
                if (response.data.team?._id) {
                    localStorage.setItem("monitorx_team_id", response.data.team._id);
                }
                showToast?.("Account created! Welcome to Monitor X");
                navigate("/dashboard");
            } else {
                showToast?.("Account created! Please sign in.");
                navigate("/login");
            }
        } catch (err) {
            setError(getFriendlyApiError(err, "Unable to create account. Please try again."));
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
                        <div style={eyebrow}>START MONITORING</div>

                        <h1 style={welcomeTitle}>
                            Build a healthier
                            <br />
                            <span style={{ color: "var(--accent)" }}>online presence.</span>
                        </h1>

                        <p style={welcomeText}>
                            Create your MonitorX account to track websites, APIs, TCP ports,
                            synthetic user flows, and server health from one unified dashboard.
                        </p>

                        <div style={featureList}>
                            <Feature
                                icon="●"
                                title="HTTP, API & TCP Monitoring"
                                text="Keyword assertions, custom headers, timeouts, and instant checks."
                            />
                            <Feature
                                icon="◷"
                                title="Latency & Uptime Reports"
                                text="Track p95 response times, 24h/7d/30d history, and export CSV reports."
                            />
                            <Feature
                                icon="⚠"
                                title="Smart Alerts & Status Pages"
                                text="Maintenance windows, alert thresholds, teams, and public status pages."
                            />
                        </div>
                    </div>

                    <div style={footerRow}>
                        <span style={copyright}>© 2026 MonitorX</span>
                        <span style={copyright}>Uptime · Synthetic · Servers</span>
                    </div>
                </div>

                {/* ================= REGISTER CARD ================= */}
                <div style={registerPanel}>
                    <div className="auth-mobile-logo">
                        <Logo size={26} textSize={17} />
                        <ApiStatusBadge status={apiStatus} />
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "20px", gap: "10px" }}>
                        <div>
                            <h2 style={heading}>Create your account</h2>
                            <p style={subheading}>Start monitoring your sites in minutes</p>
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
                        {/* Full Name */}
                        <div style={field}>
                            <label style={label} htmlFor="reg-name">Full name</label>
                            <input
                                id="reg-name"
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                placeholder="Enter your full name"
                                autoComplete="name"
                                required
                                style={input}
                            />
                        </div>

                        {/* Email */}
                        <div style={field}>
                            <label style={label} htmlFor="reg-email">Email address</label>
                            <input
                                id="reg-email"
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
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                                <label style={{ ...label, marginBottom: 0 }} htmlFor="reg-password">Password</label>
                                {password && (
                                    <span style={{ fontSize: "11px", fontWeight: 600, color: strength.color }}>
                                        {strength.label}
                                    </span>
                                )}
                            </div>
                            <div style={{ position: "relative" }}>
                                <input
                                    id="reg-password"
                                    type={showPassword ? "text" : "password"}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Min. 6 characters"
                                    autoComplete="new-password"
                                    minLength={6}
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
                            {password && (
                                <div style={{ display: "flex", gap: "4px", marginTop: "7px" }}>
                                    {[1, 2, 3, 4].map((step) => (
                                        <div
                                            key={step}
                                            style={{
                                                flex: 1,
                                                height: "3px",
                                                borderRadius: "2px",
                                                background: step <= strength.score ? strength.color : "var(--border)",
                                                transition: "background 0.2s ease",
                                            }}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Confirm Password */}
                        <div style={field}>
                            <label style={label} htmlFor="reg-confirm">Confirm password</label>
                            <div style={{ position: "relative" }}>
                                <input
                                    id="reg-confirm"
                                    type={showConfirm ? "text" : "password"}
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    placeholder="Re-enter your password"
                                    autoComplete="new-password"
                                    required
                                    style={{
                                        ...input,
                                        paddingRight: "58px",
                                        borderColor: passwordsMismatch ? "var(--down)" : "var(--border)",
                                    }}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowConfirm(!showConfirm)}
                                    style={pwToggle}
                                >
                                    {showConfirm ? "Hide" : "Show"}
                                </button>
                            </div>
                            {passwordsMismatch && (
                                <div style={{ fontSize: "11px", color: "var(--down)", marginTop: "5px" }}>
                                    Passwords do not match
                                </div>
                            )}
                        </div>

                        {/* Optional Workspace / Team Name */}
                        <div style={{ marginBottom: "14px" }}>
                            <button
                                type="button"
                                onClick={() => setShowWorkspaceOption(!showWorkspaceOption)}
                                style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "var(--accent)",
                                    fontSize: "12px",
                                    fontWeight: 500,
                                    padding: 0,
                                }}
                            >
                                {showWorkspaceOption ? "− Hide workspace option" : "+ Add workspace / team name (optional)"}
                            </button>

                            {showWorkspaceOption && (
                                <div style={{ marginTop: "8px" }}>
                                    <input
                                        type="text"
                                        value={teamName}
                                        onChange={(e) => setTeamName(e.target.value)}
                                        placeholder="e.g. Acme Engineering"
                                        style={input}
                                    />
                                </div>
                            )}
                        </div>

                        {/* Options */}
                        <div style={{ display: "flex", flexDirection: "column", gap: "8px", marginBottom: "16px" }}>
                            <label style={checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={autoSignIn}
                                    onChange={(e) => setAutoSignIn(e.target.checked)}
                                    style={checkbox}
                                />
                                <span>Sign me in automatically after registration</span>
                            </label>
                            <label style={checkboxLabel}>
                                <input
                                    type="checkbox"
                                    checked={acceptedTerms}
                                    onChange={(e) => setAcceptedTerms(e.target.checked)}
                                    style={checkbox}
                                />
                                <span>I agree to responsible monitoring use</span>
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
                        <button
                            type="submit"
                            disabled={loading || passwordsMismatch}
                            style={submitBtn}
                        >
                            {loading ? (
                                <>
                                    <span className="spin">⟳</span>
                                    Creating account...
                                </>
                            ) : (
                                <>
                                    Create account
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

                    <p style={loginText}>
                        Already have an account?{" "}
                        <Link to="/login" style={loginLink}>
                            Sign in
                        </Link>
                    </p>

                    <p style={securityText}>
                        🔒 Passwords are hashed with bcrypt & protected via JWT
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

/* ================= STYLES ================= */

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

const welcomeContent = {
    maxWidth: "430px",
};

const eyebrow = {
    fontSize: "10px",
    fontWeight: 700,
    letterSpacing: "0.14em",
    color: "var(--accent)",
    marginBottom: "14px",
};

const welcomeTitle = {
    fontSize: "38px",
    lineHeight: 1.12,
    letterSpacing: "-0.025em",
    margin: 0,
    fontWeight: 700,
};

const welcomeText = {
    color: "var(--text-secondary)",
    fontSize: "14px",
    lineHeight: 1.65,
    marginTop: "16px",
    maxWidth: "390px",
};

const featureList = {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
    marginTop: "32px",
};

const feature = {
    display: "flex",
    alignItems: "flex-start",
    gap: "12px",
};

const featureIcon = {
    width: "28px",
    height: "28px",
    borderRadius: "8px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--surface)",
    border: "1px solid var(--border)",
    color: "var(--accent)",
    fontSize: "11px",
    flexShrink: 0,
};

const featureTitle = {
    fontSize: "13px",
    fontWeight: 600,
    color: "var(--text-primary)",
};

const featureText = {
    fontSize: "12px",
    color: "var(--text-muted)",
    marginTop: "3px",
    lineHeight: 1.45,
};

const footerRow = {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: "16px",
    borderTop: "1px solid var(--border)",
};

const copyright = {
    fontSize: "11px",
    color: "var(--text-muted)",
};

const registerPanel = {
    padding: "36px 38px",
    display: "flex",
    flexDirection: "column",
    justifyContent: "center",
    background: "var(--surface)",
};

const themeBtn = {
    width: "32px",
    height: "32px",
    borderRadius: "8px",
    border: "1px solid var(--border)",
    background: "var(--bg)",
    color: "var(--text-secondary)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: "14px",
    flexShrink: 0,
};

const heading = {
    fontSize: "24px",
    margin: 0,
    fontWeight: 700,
    letterSpacing: "-0.02em",
};

const subheading = {
    fontSize: "13px",
    color: "var(--text-secondary)",
    marginTop: "6px",
    marginBottom: 0,
};

const field = {
    marginBottom: "13px",
};

const label = {
    display: "block",
    fontSize: "12px",
    fontWeight: 600,
    color: "var(--text-secondary)",
    marginBottom: "6px",
};

const input = {
    width: "100%",
    background: "var(--bg)",
    border: "1px solid var(--border)",
    borderRadius: "8px",
    padding: "11px 13px",
    color: "var(--text-primary)",
    outline: "none",
    fontSize: "13px",
};

const pwToggle = {
    position: "absolute",
    right: "10px",
    top: "50%",
    transform: "translateY(-50%)",
    background: "transparent",
    border: "none",
    color: "var(--text-muted)",
    fontSize: "11px",
    fontWeight: 600,
    padding: "4px 6px",
};

const checkboxLabel = {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    fontSize: "12px",
    color: "var(--text-secondary)",
    cursor: "pointer",
};

const checkbox = {
    accentColor: "var(--accent)",
    width: "14px",
    height: "14px",
    margin: 0,
};

const errorBox = {
    display: "flex",
    alignItems: "center",
    gap: "9px",
    background: "var(--down-bg)",
    color: "var(--down)",
    border: "1px solid var(--down)",
    padding: "10px 12px",
    borderRadius: "8px",
    fontSize: "12px",
    marginBottom: "14px",
};

const errorIcon = {
    width: "18px",
    height: "18px",
    borderRadius: "50%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "var(--down)",
    color: "#fff",
    fontSize: "11px",
    fontWeight: 700,
    flexShrink: 0,
};

const submitBtn = {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "8px",
    background: "var(--accent)",
    color: "#fff",
    border: "none",
    borderRadius: "8px",
    padding: "12px",
    fontSize: "13px",
    fontWeight: 600,
};

const arrow = {
    fontSize: "15px",
    lineHeight: 1,
};

const divider = {
    display: "flex",
    alignItems: "center",
    gap: "12px",
    margin: "20px 0 16px",
};

const dividerLine = {
    flex: 1,
    height: "1px",
    background: "var(--border)",
    display: "block",
};

const dividerText = {
    fontSize: "11px",
    color: "var(--text-muted)",
    letterSpacing: "0.06em",
};

const loginText = {
    textAlign: "center",
    fontSize: "13px",
    color: "var(--text-secondary)",
    margin: 0,
};

const loginLink = {
    color: "var(--accent)",
    fontWeight: 600,
    textDecoration: "none",
};

const securityText = {
    textAlign: "center",
    fontSize: "11px",
    color: "var(--text-muted)",
    marginTop: "18px",
    marginBottom: 0,
};

export default Register;
