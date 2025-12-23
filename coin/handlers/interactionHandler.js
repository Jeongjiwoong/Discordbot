import {
    ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder, EmbedBuilder
} from "discord.js";
import User from "../schema/User.js";

export async function handleButton(interaction) {
    const userId = interaction.user.id;
    let user = await User.findOne({ userId }) || await User.create({ userId });

    if (interaction.customId === "송금메뉴") {
        const modal = new ModdalBuilder()
            .setCustomId("송금Modal")
            .setTitle("💸 송금하기");

        const receiverInput = new TextInputBuilder()
            .setCustomId("receiver")
            .setLabel("송금할 유저 (닉네임 / ID / 멘션)")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder("@지웅 / 222333444 / nickname#0000")
            .setRequired(true);

        const amountInput = new TextInputBuilder()
            .setCustomId("amount")
            .setLabel("송금 금액")
            .setStyle(TextInputStyle.Short)
            .setPlaceholder("예: 5000")
            .setRequired(true);

        modal.addComponents(
            new ActionRowBuilder().addComponents(receiverInput),
            new ActionRowBuilder().addComponents(amountInput)
        );

        return interaction.showModal(modal);
    }

    if (interaction.customId === "통장새로고침") {
        const updatedEmbed = new EmbedBuilder()
            .setTitle(`🏦 ${interaction.user.username}님의 통장`)
            .addFields({ name: "💰 현재 잔액", value: `${user.balance.toLocaleString()}원` })
            .setColor(0x4CAF50)
            .setTimestamp();

        return interaction.update({ embeds: [updatedEmbed] });
    }
}
