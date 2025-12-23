import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} from "discord.js";

import User from "../schema/User.js";



export async function sendBankMain(interaction) {

    const userId = interaction.user.id;
    let user = await User.findOne({ userId }) || await User.create({ userId });

    const nickname = interaction.member?.displayName;
    const username = interaction.user.username;

    const displayName = nickname && nickname !== username
        ? `${nickname}(${username})`
        : username;

    const embed = new EmbedBuilder()
        .setTitle("🏦 DISCO BANK SYSTEM")
        .setDescription(`안녕하세요, **${displayName}** 님.\n원하는 서비스를 선택하세요.`)
        .addFields(
            { name: "💳 예금 잔액", value: `${user.balance.toLocaleString()}원`, inline: true },
            { name: "🏅 신용등급", value: `${user.credit.grade}`, inline: true },
            { name: "💎 VIP 등급", value: `${user.vip.level}`, inline: true }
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

    // 🔥 버튼 기반 UI는 무조건 update
    await interaction.update({
        embeds: [embed],
        components: [buttons],
        content: null
    }).catch(async () => {
        // fallback (최초 /은행 실행 같은 경우)
        await interaction.editReply({
            embeds: [embed],
            components: [buttons],
            content: null
        }).catch(() => { });
    });
}
