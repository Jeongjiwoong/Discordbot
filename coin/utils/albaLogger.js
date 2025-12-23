import { EmbedBuilder } from "discord.js";
import AlbaLog from "../schema/AlbaLog.js";

const ALBA_LOG_CHANNEL = "1447590112744706089";

export async function logAlba(interaction, user, delta, balance, reason = "사유 없음") {

    // DB 저장
    await AlbaLog.create({
        userId: user.userId,
        username: interaction.user.username,
        delta,
        balance,
        reason
    });

    // 로그 embed 생성
    const logEmbed = new EmbedBuilder()
        .setColor(delta >= 0 ? "#2ecc71" : "#e74c3c")
        .setTitle("📌 알바 결과 기록")
        .addFields(
            { name: "🧑 사용자", value: `${interaction.user}`, inline: false },
            { name: "💰 변동 금액", value: `${delta >= 0 ? "+" : ""}${delta.toLocaleString()}원`, inline: true },
            { name: "💳 현재 잔액", value: `${balance.toLocaleString()}원`, inline: true },
            { name: "📌 사유", value: reason }
        )
        .setTimestamp();

    // 로그 채널 전송
    try {
        const logChannel = await interaction.guild.channels.fetch(ALBA_LOG_CHANNEL).catch(() => null);
        if (logChannel) await logChannel.send({ embeds: [logEmbed] });
    } catch (err) {
        console.error("🔥 알바 로그 채널 전송 실패:", err);
    }
}
