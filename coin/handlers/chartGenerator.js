// =======================================
// 📁 handlers/economy/chartGenerator.js
// =======================================

import fs from "fs";
import path from "path";

// 📌 로그 읽기
async function collectLast7DaysRates() {
    const file = path.resolve("./data/interestHistory.json");

    if (!fs.existsSync(file)) return {
        labels: [],
        saving: [],
        loan: []
    };

    const logs = JSON.parse(fs.readFileSync(file, "utf8"));

    return {
        labels: logs.map(e => e.date),
        saving: logs.map(e => (e.saving * 100).toFixed(2)),
        loan: logs.map(e => (e.loan * 100).toFixed(2))
    };
}

// 📌 차트 URL 생성
export async function generateChartURL() {
    const data = await collectLast7DaysRates();

    if (!data.labels.length) return null; // 로그 없을 때 대비

    const config = {
        type: "line",
        data: {
            labels: data.labels,
            datasets: [
                {
                    label: "Saving Rate (%)",
                    data: data.saving,
                    borderColor: "#27ae60",
                    borderWidth: 3,
                    tension: 0.3
                },
                {
                    label: "Loan Rate (%)",
                    data: data.loan,
                    borderColor: "#e74c3c",
                    borderWidth: 3,
                    tension: 0.3
                }
            ]
        },
        options: {
            plugins: {
                legend: { labels: { color: "white" } }
            },
            scales: {
                x: { ticks: { color: "white" } },
                y: { ticks: { color: "white" } }
            },
            backgroundColor: "#111"
        }
    };

    return `https://quickchart.io/chart?width=800&height=400&c=${encodeURIComponent(JSON.stringify(config))}`;
}
