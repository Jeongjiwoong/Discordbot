import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import AlbaLog from "../schema/AlbaLog.js";

export default {
    data: new SlashCommandBuilder()
        .setName("알바내역조회")
        .setDescription("본인의 알바 내역을 확인합니다."),

    async execute(interaction) {
        const logs = await AlbaLog.find({ userId: interaction.user.id }).sort({ timestamp: -1 }).limit(10);

        if (!logs.length) {
            return interaction.reply("📭 저장된 알바 기록이 없습니다.");
        }

        const embed = new EmbedBuilder()
            .setTitle(`📑 ${interaction.user.username}님의 최근 알바 내역`)
            .setColor("#00aaff");

        logs.forEach((log, index) => {
            embed.addFields({
                name: `#${index + 1} — ${log.timestamp.toLocaleDateString()} ${log.timestamp.toLocaleTimeString()}`,
                value: `💰 변동: **${log.delta >= 0 ? "+" : ""}${log.delta.toLocaleString()}원**\n💳 잔액: **${log.balance.toLocaleString()}원**\n📌 사유: ${log.reason}`
            });
        });

        interaction.reply({ embeds: [embed] });
    }
};
