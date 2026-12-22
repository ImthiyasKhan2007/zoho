const express = require("express");
const router = express.Router();

const Team = require("../models/Team");
const { protect } = require("../middleware/authMiddleware");
const {
    createTeam,
    getMyTeams,
    getTeamDetails,
    inviteUser,
    getTeamInvitations,
    getMyInvitations,
    acceptInvitation,
    removeMember,
    changeMemberRole,
    deleteTeam,
} = require("../controllers/teamController");

// Resolve team from x-team-id header (or query/body) and verify membership
const requireTeamMember = async (req, res, next) => {
    try {
        const teamId = req.headers["x-team-id"] || req.query.teamId || req.body?.teamId;
        if (!teamId) {
            return res.status(400).json({ message: "x-team-id header is required" });
        }
        const team = await Team.findById(teamId);
        if (!team) {
            return res.status(404).json({ message: "Team not found" });
        }
        const member = team.members.find(
            (m) => m.user.toString() === req.user._id.toString()
        );
        if (!member) {
            return res.status(403).json({ message: "You are not a member of this team" });
        }
        req.team = team;
        req.memberRole = member.role;
        next();
    } catch (error) {
        return res.status(500).json({ message: "Failed to verify team membership" });
    }
};

const requireTeamAdmin = (req, res, next) => {
    if (!["owner", "admin"].includes(req.memberRole)) {
        return res.status(403).json({ message: "Admin or owner role required" });
    }
    next();
};

// Matches client/src/api/teamApi.js
router.get("/", protect, getMyTeams);
router.post("/", protect, createTeam);
router.get("/current", protect, requireTeamMember, getTeamDetails);
router.delete("/current", protect, requireTeamMember, requireTeamAdmin, deleteTeam);
router.post("/invite", protect, requireTeamMember, requireTeamAdmin, inviteUser);
router.get("/invitations", protect, requireTeamMember, requireTeamAdmin, getTeamInvitations);
router.get("/invitations/me", protect, getMyInvitations);
router.post("/invitations/accept", protect, acceptInvitation);
router.delete("/members/:userId", protect, requireTeamMember, requireTeamAdmin, removeMember);
router.patch("/members/:userId/role", protect, requireTeamMember, requireTeamAdmin, changeMemberRole);

module.exports = router;
