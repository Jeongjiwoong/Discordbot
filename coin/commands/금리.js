import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import { getEconomyRates, getDailyEconomyReport } from "../handlers/dailyInterest.js";

export default {
    data: new SlashCommandBuilder()
        .setName("금리")
        .setDescription("📈 현재 시장 금리를 확인합니다."),

    async execute(interaction) {

        await interaction.deferReply({ ephemeral: false });

        const previousRates = {
            saving: interaction.client.lastRates?.saving || 0,
            loan: interaction.client.lastRates?.loan || 0
        };

        const currentRates = await getEconomyRates();
        const report = await getDailyEconomyReport(previousRates);

        interaction.client.lastRates = currentRates;

        const embed = new EmbedBuilder()
            .setTitle("📊 현재 시장 금리 정보")
            .setDescription("💡 경제는 매일 변동합니다. 아래는 실시간 정보입니다.")
            .addFields(
                {
                    name: "💰 저축 금리",
                    value: `${(currentRates.saving * 100).toFixed(2)}% ${report.savingDiff > 0 ? "📈 상승" : "📉 하락"}`,
                    inline: true
                },
                {
                    name: "💳 대출 금리",
                    value: `${(currentRates.loan * 100).toFixed(2)}% ${report.loanDiff > 0 ? "🔥 증가" : "🧊 완화"}`,
                    inline: true
                },
                {
                    name: "📊 최근 변동폭",
                    value: `저축: **${report.savingDiff}%** | 대출: **${report.loanDiff}%**`,
                }
            )
            .setColor(report.savingDiff > 0 || report.loanDiff > 0 ? "#F44336" : "#4CAF50")
            .setTimestamp();

        return interaction.editReply({ embeds: [embed] });
    }
};
