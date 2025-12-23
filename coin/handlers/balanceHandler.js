import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import User from "../schema/User.js";

/**
 * 💰 잔액 확인 핸들러
 * 버튼 interaction 전용
 */
export async function handleBalanceCheck(interaction) {

    const userId = interaction.user.id;
    const user = await User.findOne({ userId });

    if (!user) {
        await interaction.update({
            content: "❌ 유저 정보를 찾을 수 없습니다.",
            embeds: [],
            components: []
        }).catch(() => { });
        return;
    }

    const embed = new EmbedBuilder()
        .setTitle("💰 잔액 확인")
        .setDescription(
            `현재 잔액은\n\n` +
            `💳 **${user.balance.toLocaleString()}원** 입니다.`
        )
        .setColor("#43A047")
        .setTimestamp();

    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("BANK_ACCOUNT")
            .setLabel("◀ 돌아가기")
            .setStyle(ButtonStyle.Secondary)
    );

    // 🔥 버튼 interaction → 무조건 update
    await interaction.update({
        embeds: [embed],
        components: [buttons],
        content: null
    });
}
