const axios = require("axios");
const si = require("systeminformation");

const API_KEY = process.env.MONITORX_API_KEY;
const BASE_URL = (process.env.MONITORX_API_URL || "https://server-tau-black.vercel.app/api").replace(/\/+$/, "");

if (!API_KEY) {
    console.error("❌ No API key provided. Set MONITORX_API_KEY env var before running agent.js");
    process.exit(1);
}

const SERVER_URL = `${BASE_URL}/servers/report`;

const collectAndSend = async () => {
    try {
        const cpu = await si.currentLoad();
        const mem = await si.mem();
        const disk = await si.fsSize();
        const time = await si.time();

        const cpuUsage = Math.round(cpu.currentLoad);
        const ramUsage = Math.round(mem.active / (1024 * 1024));
        const ramTotal = Math.round(mem.total / (1024 * 1024));
        const diskUsage = disk[0] ? Math.round(disk[0].used / (1024 * 1024 * 1024)) : 0;
        const diskTotal = disk[0] ? Math.round(disk[0].size / (1024 * 1024 * 1024)) : 0;

        await axios.post(SERVER_URL, {
            apiKey: API_KEY,
            cpuUsage,
            ramUsage,
            ramTotal,
            diskUsage,
            diskTotal,
            uptime: Math.round(time.uptime),
        });

        console.log(`📊 Sent stats: CPU ${cpuUsage}% | RAM ${ramUsage}/${ramTotal}MB | Disk ${diskUsage}/${diskTotal}GB`);
    } catch (error) {
        console.error("❌ Failed to send stats:", error.message);
    }
};

collectAndSend();
setInterval(collectAndSend, 30000);

console.log(`🚀 Monitor X agent started. Reporting to ${SERVER_URL} every 30s...`);
