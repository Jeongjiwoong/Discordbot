// commands/경제순위.js
import { SlashCommandBuilder } from "discord.js";
import User from "../schema/User.js";
import { getLeaderboardRank, getFullLeaderboard } from "../handlers/leaderboardManager.js";

export default {
    data: new SlashCommandBuilder()
        .setName("경제순위") // ✅ 영어만
        .setDescription("📊 서버 내 경제 순위를 확인합니다."),

    async execute(interaction) {
        await interaction.deferReply();

        const users = await User.find();
        if (!users.length) {
            return interaction.editReply("🚫 아직 경제 시스템에 참여한 사용자가 없습니다.");
        }

        const leaderboard = await getFullLeaderboard(10);

        const boardText = leaderboard
            .map(p => `**${p.rank}위** | <@${p.userId}> → 💰 **${p.totalWealth.toLocaleString()}원**`)
            .join("\n");

        const me = await getLeaderboardRank(interaction.user.id);

        const embed = {
            title: "🏆 서버 경제 랭킹",
            color: 0x00ff9d,
            description: boardText,
            footer: {
                text: `📈 당신은 현재 ${me.position}위 (총자산: ${me.wealth.toLocaleString()}원)`
            }
        };

        await interaction.editReply({ embeds: [embed] });
    }
};
