const nodemailer = require("nodemailer");

const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

const sendDownAlert = async (userEmail, monitor) => {
    try {
        const info = await transporter.sendMail({
            from: `"Monitor X" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `🔴 ${monitor.name} is DOWN`,
            html: `
                <h2>Monitor Alert</h2>
                <p><strong>${monitor.name}</strong> (${monitor.url}) appears to be down.</p>
                <p>Detected at: ${new Date().toLocaleString()}</p>
                <p>We'll keep checking and notify you when it's back up.</p>
            `,
        });
        console.log(`📧 Down alert email sent for "${monitor.name}"`, info.messageId);
    } catch (error) {
        console.error("❌ Error sending down alert:", error.message);
    }
};

const sendUpAlert = async (userEmail, monitor) => {
    try {
        const info = await transporter.sendMail({
            from: `"Monitor X" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `✅ ${monitor.name} is back UP`,
            html: `
                <h2>Monitor Recovered</h2>
                <p><strong>${monitor.name}</strong> (${monitor.url}) is back online.</p>
                <p>Recovered at: ${new Date().toLocaleString()}</p>
            `,
        });
        console.log(`📧 Recovery alert email sent for "${monitor.name}"`, info.messageId);
    } catch (error) {
        console.error("❌ Error sending recovery alert:", error.message);
    }
};

const sendTeamInvite = async (inviteEmail, inviterName, teamName, inviteLink) => {
    try {
        const info = await transporter.sendMail({
            from: `"Monitor X" <${process.env.EMAIL_USER}>`,
            to: inviteEmail,
            subject: `👥 You're invited to join ${teamName} on Monitor X`,
            html: `
                <h2>Team Invitation</h2>
                <p><strong>${inviterName}</strong> invited you to join <strong>${teamName}</strong> on Monitor X.</p>
                <p><a href="${inviteLink}">Click here to accept the invitation</a></p>
            `,
        });
        console.log(`📧 Team invite sent to ${inviteEmail}`, info.messageId);
    } catch (error) {
        console.error("❌ Error sending team invite:", error.message);
    }
};

module.exports = { sendDownAlert, sendUpAlert, sendTeamInvite };