// commands/신용.js
import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import User from "../schema/User.js";

export default {
    data: new SlashCommandBuilder()
        .setName("신용")
        .setDescription("📊 자신의 신용점수 및 등급을 확인합니다."),

    async execute(interaction) {
        const user = await User.findOne({ userId: interaction.user.id });

        const embed = new EmbedBuilder()
            .setTitle("📊 신용 평가 결과")
            .setDescription(`💳 **${interaction.user.username}**님의 신용내역`)
            .addFields(
                { name: "🔢 점수", value: `${user.credit.score}`, inline: true },
                { name: "🏅 등급", value: `${user.credit.grade}`, inline: true },
                { name: "💎 VIP", value: `${user.vip.level}`, inline: true }
            )
            .setColor("#FFD700")
            .setThumbnail(interaction.user.displayAvatarURL());

        return interaction.reply({ embeds: [embed] });
    }
};
