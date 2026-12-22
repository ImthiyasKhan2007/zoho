const { Resend } = require("resend");

let resendClient = null;

const getResendClient = () => {
    if (!process.env.RESEND_API_KEY) {
        return null;
    }
    if (!resendClient) {
        resendClient = new Resend(process.env.RESEND_API_KEY);
    }
    return resendClient;
};

const sendDownAlert = async (userEmail, monitor) => {
    const resend = getResendClient();
    if (!resend) {
        console.warn(`⚠️ RESEND_API_KEY not set — skipping down alert for "${monitor.name}"`);
        return;
    }
    try {
        const result = await resend.emails.send({
            from: process.env.ALERT_FROM_EMAIL || "Monitor X <onboarding@resend.dev>",
            to: userEmail,
            subject: `🔴 ${monitor.name} is DOWN`,
            html: `
                <h2>Monitor Alert</h2>
                <p><strong>${monitor.name}</strong> (${monitor.url}) appears to be down.</p>
                ${monitor.lastError ? `<p>Reason: <code>${monitor.lastError}</code></p>` : ""}
                <p>Detected at: ${new Date().toLocaleString()}</p>
                <p>We'll keep checking and notify you when it's back up.</p>
            `,
        });
        console.log(`📧 Down alert email sent for "${monitor.name}"`, result.data?.id);
    } catch (error) {
        console.error("❌ Error sending down alert:", error.message);
    }
};

const sendUpAlert = async (userEmail, monitor) => {
    const resend = getResendClient();
    if (!resend) {
        console.warn(`⚠️ RESEND_API_KEY not set — skipping recovery alert for "${monitor.name}"`);
        return;
    }
    try {
        const result = await resend.emails.send({
            from: process.env.ALERT_FROM_EMAIL || "Monitor X <onboarding@resend.dev>",
            to: userEmail,
            subject: `✅ ${monitor.name} is back UP`,
            html: `
                <h2>Monitor Recovered</h2>
                <p><strong>${monitor.name}</strong> (${monitor.url}) is back online.</p>
                <p>Recovered at: ${new Date().toLocaleString()}</p>
            `,
        });
        console.log(`📧 Recovery alert email sent for "${monitor.name}"`, result.data?.id);
    } catch (error) {
        console.error("❌ Error sending recovery alert:", error.message);
    }
};

module.exports = { sendDownAlert, sendUpAlert };
