import { EmbedBuilder } from "discord.js";
import { formatGeneralReport } from "./economyReportFormatter.js";
import { formatVipReport } from "./vipReportFormatter.js";
import { getDailyEconomyReport } from "./dailyInterest.js";
import User from "../schema/User.js";

// ▶ 중복 전송 방지 (당일 이미 보냈는지 기록)
let lastSentDate = null;

export async function sendEconomyReport(client, previousRates) {

    const today = new Date().toLocaleDateString();

    // 🔒 하루 1회 알림 보장
    if (lastSentDate === today) {
        console.log(`⚠ 이미 ${today}에 금융 리포트 전송 완료됨. 중복 방지.`);
        return;
    }

    // 최신 금리 DB 반영
    const report = await getDailyEconomyReport(previousRates);

    const publicChannel = client.channels.cache.get(process.env.ECONOMY_NEWS_CHANNEL);
    const vipChannel = client.channels.cache.get(process.env.VIP_REPORT_CHANNEL);

    if (!publicChannel) return console.log("❌ ECONOMY_NEWS_CHANNEL 없음 → 전송 중단");

    // ───────── 일반 공지 ─────────
    const general = formatGeneralReport(report);

    const generalEmbed = new EmbedBuilder()
        .setTitle(general.title)
        .setDescription(general.content)
        .setColor(report.savingDiff > 0 ? "#00B13F" : "#FF3B30")
        .setImage(general.gif)
        .setTimestamp();

    await publicChannel.send({ embeds: [generalEmbed] });
    console.log("📢 일반 유저 경제 리포트 전송 완료");


    // ───────── VIP 공지 ─────────
    if (vipChannel) {
        const users = await User.find();

        for (const user of users) {
            if (user.vip?.level === "Normal") continue;

            const vipData = await formatVipReport(report, user);

            const vipEmbed = new EmbedBuilder()
                .setTitle(vipData.title)
                .setDescription(vipData.content)
                .setColor("#FFD700")
                .setImage(vipData.gif)
                .setTimestamp();

            await vipChannel.send({
                content: `💎 <@${user.userId}>`,
                embeds: [vipEmbed]
            });
        }

        console.log("💎 VIP 경제 리포트 전송 완료");
    }

    // 🏁 하루 1회 기준 저장
    lastSentDate = today;
}
