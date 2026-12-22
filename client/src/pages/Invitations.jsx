import { useEffect, useState, useCallback } from "react";
import AppShell from "../components/AppShell";
import { getMyInvitations, acceptInvitation } from "../api/teamApi";
import { useTeam } from "../context/TeamContext";
import { useToast } from "../components/Toast";
import { getFriendlyApiError } from "../api/axios";

function Invitations() {
    const [invitations, setInvitations] = useState([]);
    const [loading, setLoading] = useState(true);
    const { reloadTeams } = useTeam();
    const showToast = useToast();

    const loadInvitations = useCallback(async () => {
        try {
            const data = await getMyInvitations();
            setInvitations(Array.isArray(data) ? data : []);
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to load invitations"), "error");
        } finally {
            setLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        loadInvitations();
    }, [loadInvitations]);

    const handleAccept = async (token) => {
        try {
            await acceptInvitation(token);
            showToast("Invitation accepted!");
            await reloadTeams();
            loadInvitations();
        } catch (err) {
            showToast(getFriendlyApiError(err, "Failed to accept invitation"), "error");
        }
    };

    return (
        <AppShell title="Invitations" subtitle="Pending team invitations">
            {loading ? (
                <p style={{ color: "var(--text-secondary)" }}>Loading invitations…</p>
            ) : invitations.length === 0 ? (
                <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: "var(--radius)", padding: "48px 20px", textAlign: "center", color: "var(--text-muted)" }}>
                    No pending invitations.
                </div>
            ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                    {invitations.map((invitation) => (
                        <div
                            key={invitation._id}
                            style={{
                                background: "var(--surface)",
                                border: "1px solid var(--border)",
                                borderRadius: "var(--radius)",
                                padding: "20px",
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "center",
                                flexWrap: "wrap",
                                gap: "12px",
                            }}
                        >
                            <div>
                                <h3 style={{ fontSize: "16px", marginBottom: "6px" }}>{invitation.team?.name}</h3>
                                <div style={{ fontSize: "13px", color: "var(--text-secondary)" }}>
                                    Invited by <strong>{invitation.invitedBy?.name || "Team Admin"}</strong> · Role:{" "}
                                    <span style={{ color: "var(--accent)", textTransform: "capitalize" }}>{invitation.role}</span>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => handleAccept(invitation.token)}
                                style={{
                                    background: "var(--accent)",
                                    color: "#fff",
                                    border: "none",
                                    borderRadius: "var(--radius-sm)",
                                    padding: "9px 18px",
                                    fontWeight: 600,
                                    fontSize: "13px",
                                }}
                            >
                                Accept invite
                            </button>
                        </div>
                    ))}
                </div>
            )}
        </AppShell>
    );
}

export default Invitations;
