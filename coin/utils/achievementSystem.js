import Achievement from "../schema/Achievement.js";
import User from "../schema/User.js";
import { checkCondition } from "./achievementConditions.js";
import { EmbedBuilder } from "discord.js";

// 심미적 rarity 색상
const rarityColors = {
    normal: "#A8B0C1",
    rare: "#4CAF50",
    legendary: "#F1C40F",
    secret: "#9C27B0"
};

export async function checkAchievement(userId, interaction, context = {}) {

    const user = await User.findOne({ userId });
    if (!user) return;

    const achievements = await Achievement.find();

    for (const a of achievements) {

        if (user.achievements.includes(a.id)) continue;

        if (!checkCondition(a, user, context)) continue;

        user.achievements.push(a.id);
        await user.save();

        // 획득 효과 (히든 업적은 🎭 표시)
        const prefix = a.rarity === "secret" ? "🎭 숨겨진 업적 해금!" : "🏆 업적 달성!";

        const embed = new EmbedBuilder()
            .setTitle(`${prefix} — ${a.name}`)
            .setDescription(a.description)
            .setColor(rarityColors[a.rarity] ?? "#ffffff");

        await interaction.followUp({ embeds: [embed] });
    }
}
