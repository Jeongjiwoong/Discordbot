// handlers/accountMenu.js
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import User from "../schema/User.js";

export async function sendAccountMenu(interaction) {

    const userId = interaction.user.id;
    let user = await User.findOne({ userId }) || await User.create({ userId });

    const embed = new EmbedBuilder()
        .setTitle(`🏦 내 통장`)
        .setDescription(`원하시는 작업을 선택하세요.`)
        .addFields(
            { name: "💳 예금 잔액", value: `${user.balance.toLocaleString()}원`, inline: true },
            { name: "📄 거래내역", value: user.transactions?.length > 0 ? `${user.transactions.length}건` : "없음", inline: true }
        )
        .setColor("#1E88E5")
        .setTimestamp();

    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("BANK_BALANCE")
            .setLabel("💰 잔액 확인")
            .setStyle(ButtonStyle.Primary),

        new ButtonBuilder()
            .setCustomId("BANK_TRANSFER")
            .setLabel("💸 송금하기")
            .setStyle(ButtonStyle.Success),

        new ButtonBuilder()
            .setCustomId("BANK_HISTORY")
            .setLabel("📜 거래내역")
            .setStyle(ButtonStyle.Secondary),

        new ButtonBuilder()
            .setCustomId("BANK_BACK")
            .setLabel("◀ 돌아가기")
            .setStyle(ButtonStyle.Danger)
    );

    // 🔁 기존 메시지를 업데이트하는 것을 우선 시
    try {
        await interaction.update({ embeds: [embed], components: [buttons], content: null });
    } catch (err) {
        // fallback: 이미 update가 불가능한 상태면 editReply
        await interaction.editReply({ embeds: [embed], components: [buttons], content: null }).catch(() => { });
    }
}
