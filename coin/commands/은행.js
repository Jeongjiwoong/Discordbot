// commands/은행.js
import { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder } from "discord.js";
import User from "../schema/User.js";

export default {
    data: new SlashCommandBuilder()
        .setName("은행")
        .setDescription("🏦 은행 시스템을 열어봅니다."),

    async execute(interaction) {

        const userId = interaction.user.id;
        let user = await User.findOne({ userId }) || await User.create({ userId });

        const embed = new EmbedBuilder()
            .setTitle(`🏦 DISCO BANK SYSTEM`)
            .setDescription(`안녕하세요, **${interaction.user.username}** 님.\n원하는 서비스를 선택하세요.`)
            .addFields(
                { name: "💳 예금 잔액", value: `${user.balance.toLocaleString()}원`, inline: true },
                { name: "🏅 신용등급", value: `${user.credit.grade} `, inline: true },
                { name: "💎 VIP 등급", value: `${user.vip.level} `, inline: true }
            )
            .setColor("#2B7FE2")
            .setTimestamp();

        const buttons = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("BANK_ACCOUNT")
                .setLabel("🏦 내 통장")
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId("BANK_REFRESH")
                .setLabel("🔄 새로고침")
                .setStyle(ButtonStyle.Secondary)
        );

        await interaction.reply({ embeds: [embed], components: [buttons] });
    }
};
