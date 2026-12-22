import { useEffect, useState, useCallback } from "react";
import AppShell from "../components/AppShell";
import { getCurrentTeam, inviteUser, removeMember, changeMemberRole } from "../api/teamApi";
import { useTeam } from "../context/TeamContext";
import { useToast } from "../components/Toast";
import { getFriendlyApiError } from "../api/axios";

function Teams() {
    const { teams, currentTeam, switchTeam, addTeam } = useTeam();
    const showToast = useToast();

    const [team, setTeam] = useState(null);
    const [newTeamName, setNewTeamName] = useState("");
    const [creating, setCreating] = useState(false);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState("member");
    const [loading, setLoading] = useState(true);
    const [inviting, setInviting] = useState(false);

    const currentUser = JSON.parse(localStorage.getItem("user") || "{}");
    const myId = currentUser.id || currentUser._id;

    const loadTeam = useCallback(async () => {
        if (!currentTeam) {
            setLoading(false);
            return;
        }
        try {
            const data = await getCurrentTeam(currentTeam._id);
            setTeam(data);
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to load team details"), "error");
        } finally {
            setLoading(false);
        }
    }, [currentTeam, showToast]);

    useEffect(() => {
        loadTeam();
    }, [loadTeam]);

    const getMyRole = () => {
        if (!team) return null;
        const member = team.members.find((item) => (item.user?._id || item.user?.id) === myId);
        return member?.role;
    };

    const handleCreateTeam = async (e) => {
        e.preventDefault();
        if (!newTeamName.trim()) return;
        setCreating(true);
        try {
            await addTeam(newTeamName.trim());
            setNewTeamName("");
            showToast("Team created!");
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to create team"), "error");
        } finally {
            setCreating(false);
        }
    };

    const handleInvite = async (e) => {
        e.preventDefault();
        if (!email.trim()) return;
        setInviting(true);
        try {
            await inviteUser(currentTeam._id, email.trim().toLowerCase(), role);
            showToast(`Invitation sent to ${email.trim()}`);
            setEmail("");
        } catch (err) {
            showToast(getFriendlyApiError(err, "Invitation failed"), "error");
        } finally {
            setInviting(false);
        }
    };

    const handleRemove = async (userId) => {
        if (!window.confirm("Remove this member from the team?")) return;
        try {
            await removeMember(currentTeam._id, userId);
            showToast("Member removed");
            loadTeam();
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to remove member"), "error");
        }
    };

    const handleRoleChange = async (userId, newRole) => {
        try {
            await changeMemberRole(currentTeam._id, userId, newRole);
            showToast("Member role updated");
            loadTeam();
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to update role"), "error");
        }
    };

    const myRole = getMyRole();
    const canManage = myRole === "owner" || myRole === "admin";

    return (
        <AppShell title="Teams" subtitle="Collaborate and manage team members">
            {/* CREATE TEAM */}
            <div style={card}>
                <h3 style={{ fontSize: "15px", marginBottom: "12px" }}>Create a new team</h3>
                <form onSubmit={handleCreateTeam} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                    <input
                        type="text"
                        placeholder="Team name (e.g. Platform Ops)"
                        value={newTeamName}
                        onChange={(e) => setNewTeamName(e.target.value)}
                        required
                        style={{ ...inputStyle, flex: "1 1 220px" }}
                    />
                    <button type="submit" disabled={creating} style={primaryBtn}>
                        {creating ? "Creating…" : "+ Create team"}
                    </button>
                </form>

                {teams.length > 1 && (
                    <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "14px" }}>
                        {teams.map((t) => (
                            <button
                                key={t._id}
                                type="button"
                                onClick={() => switchTeam(t)}
                                style={{
                                    padding: "6px 12px",
                                    borderRadius: "20px",
                                    border: t._id === currentTeam?._id ? "1px solid var(--accent)" : "1px solid var(--border)",
                                    background: t._id === currentTeam?._id ? "var(--accent)" : "var(--bg)",
                                    color: t._id === currentTeam?._id ? "#fff" : "var(--text-secondary)",
                                    fontSize: "12px",
                                }}
                            >
                                {t.name}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            {!currentTeam ? (
                <div style={{ ...card, textAlign: "center", color: "var(--text-muted)", padding: "48px 20px" }}>
                    No team selected yet. Create one above to invite collaborators.
                </div>
            ) : loading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading team…</p>
            ) : (
                <>
                    <div style={card}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "10px" }}>
                            <div>
                                <h2 style={{ fontSize: "20px" }}>{team?.name}</h2>
                                <p style={{ color: "var(--text-secondary)", fontSize: "13px", margin: "4px 0 0" }}>
                                    Your role: <strong style={{ color: "var(--accent)", textTransform: "capitalize" }}>{myRole || "member"}</strong>
                                </p>
                            </div>
                            <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                                {team?.members?.length || 0} member{(team?.members?.length || 0) === 1 ? "" : "s"}
                            </span>
                        </div>
                    </div>

                    {canManage && (
                        <div style={card}>
                            <h3 style={{ fontSize: "15px", marginBottom: "12px" }}>Invite member</h3>
                            <form onSubmit={handleInvite} style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                                <input
                                    type="email"
                                    placeholder="teammate@company.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    required
                                    style={{ ...inputStyle, flex: "1 1 220px" }}
                                />
                                <select value={role} onChange={(e) => setRole(e.target.value)} style={inputStyle}>
                                    <option value="member">Member</option>
                                    <option value="admin">Admin</option>
                                </select>
                                <button type="submit" disabled={inviting} style={primaryBtn}>
                                    {inviting ? "Sending…" : "Send invite"}
                                </button>
                            </form>
                        </div>
                    )}

                    <div style={card}>
                        <h3 style={{ fontSize: "15px", marginBottom: "14px" }}>Members</h3>
                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "13px" }}>
                                <thead>
                                    <tr style={{ borderBottom: "1px solid var(--border)", color: "var(--text-secondary)", textAlign: "left" }}>
                                        <th style={th}>Name</th>
                                        <th style={th}>Email</th>
                                        <th style={th}>Role</th>
                                        {canManage && <th style={th}>Actions</th>}
                                    </tr>
                                </thead>
                                <tbody>
                                    {team?.members.map((member) => {
                                        const uid = member.user?._id || member.user?.id;
                                        return (
                                            <tr key={uid} style={{ borderBottom: "1px solid var(--border)" }}>
                                                <td style={td}>{member.user?.name}</td>
                                                <td style={{ ...td, color: "var(--text-secondary)" }}>{member.user?.email}</td>
                                                <td style={{ ...td, textTransform: "capitalize" }}>{member.role}</td>
                                                {canManage && (
                                                    <td style={td}>
                                                        {member.role !== "owner" && (
                                                            <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                                                                <select
                                                                    value={member.role}
                                                                    onChange={(e) => handleRoleChange(uid, e.target.value)}
                                                                    style={{ ...inputStyle, padding: "6px 8px", fontSize: "12px" }}
                                                                >
                                                                    <option value="member">Member</option>
                                                                    <option value="admin">Admin</option>
                                                                </select>
                                                                <button
                                                                    type="button"
                                                                    onClick={() => handleRemove(uid)}
                                                                    style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--down)", borderRadius: "var(--radius-sm)", padding: "6px 10px", fontSize: "12px" }}
                                                                >
                                                                    Remove
                                                                </button>
                                                            </div>
                                                        )}
                                                    </td>
                                                )}
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </>
            )}
        </AppShell>
    );
}

const card = { background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "20px", marginBottom: "18px" };
const inputStyle = { background: "var(--bg)", border: "1px solid var(--border)", borderRadius: "var(--radius-sm)", padding: "9px 12px", color: "var(--text-primary)", fontSize: "13px" };
const primaryBtn = { background: "var(--accent)", color: "#fff", border: "none", borderRadius: "var(--radius-sm)", padding: "9px 16px", fontWeight: 600, fontSize: "13px" };
const th = { padding: "10px 8px", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.04em" };
const td = { padding: "12px 8px" };

export default Teams;
