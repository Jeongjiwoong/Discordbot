import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} from "discord.js";
import User from "../schema/User.js";
import { pickGuestEvent } from "../handlers/손님이벤트.js";

function wait(ms) {
    return new Promise(res => setTimeout(res, ms));
}

// ---------------------- Select Menu Action ----------------------
async function sendGuestConfirm(interaction) {
    await interaction.deferUpdate(); // 🟢 안정 처리

    const userId = interaction.user.id;
    let user = await User.findOne({ userId }) || await User.create({ userId });

    const embed = new EmbedBuilder()
        .setTitle("👥 손님 맞이")
        .setDescription("손님을 맞이하시겠습니까?\n\n> 입장 비용: **-100원**")
        .addFields({ name: "현재 잔액", value: `${user.balance}원` })
        .setColor("#F1C40F");

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("GUEST_ACCEPT")
            .setLabel("예")
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId("GUEST_DECLINE")
            .setLabel("아니오")
            .setStyle(ButtonStyle.Danger)
    );

    return interaction.editReply({
        embeds: [embed],
        components: [row],
        content: ""
    });
}

// ---------------------- Export Event ----------------------
export default {
    name: "interactionCreate",
    async execute(interaction) {

        // ▼ Select Menu Handler
        if (interaction.isStringSelectMenu()) {

            if (interaction.customId === "ALBA_SELECT") {
                const value = interaction.values[0];

                await interaction.deferUpdate(); // 🟢 FIXED
                if (value === "guest") return sendGuestConfirm(interaction);

                if (value === "stock")
                    return interaction.editReply({
                        content: "📦 재고 정리는 아직 준비 중입니다!",
                        embeds: [],
                        components: []
                    });

                if (value === "etc")
                    return interaction.editReply({
                        content: "🧹 다른 알바는 곧 추가됩니다!",
                        embeds: [],
                        components: []
                    });
            }
        }

        // ▼ BUTTON HANDLER
        if (interaction.isButton()) {

            // ------------------ CANCEL BUTTON ------------------
            if (interaction.customId === "GUEST_DECLINE") {
                await interaction.deferUpdate(); // ⭐ 버튼 응답 처리
                return interaction.editReply({
                    content: "❌ 손님 맞이하기를 취소했습니다.",
                    embeds: [],
                    components: []
                });
            }

            // ------------------ ACCEPT BUTTON ------------------
            if (interaction.customId === "GUEST_ACCEPT") {

                await interaction.deferUpdate(); // ⭐ FIX FOR BUTTON FAIL

                const userId = interaction.user.id;
                let user = await User.findOne({ userId }) || await User.create({ userId });

                if (user.balance < 100) {
                    return interaction.editReply({
                        content: "❌ 잔액이 부족합니다!",
                        embeds: [],
                        components: []
                    });
                }

                // 💸 입장 비용 차감
                user.balance -= 100;
                await user.save();

                // 🔔 애니메이션 처리
                await interaction.editReply({ content: "🔔 띠..." });
                await wait(350);
                await interaction.editReply({ content: "🔔 띠롱..." });
                await wait(350);
                await interaction.editReply({ content: "🔔 띠롱띠롱~ 문이 열립니다..." });
                await wait(650);

                // 🎭 랜덤 손님 이벤트 실행
                const before = user.balance;
                const event = pickGuestEvent();
                user.balance += event.delta;
                await user.save();

                const delta = event.delta > 0 ? `+${event.delta}원` : `${event.delta}원`;

                const embed = new EmbedBuilder()
                    .setTitle(`👤 오늘의 손님 - ${event.categoryLabel}`)
                    .setDescription(event.text)
                    .addFields(
                        { name: "입장비", value: "-100원", inline: true },
                        { name: "변동 금액", value: delta, inline: true },
                        { name: "이전 잔액", value: `${before}원` },
                        { name: "현재 잔액", value: `${user.balance}원` }
                    )
                    .setColor(event.delta >= 0 ? "#2ECC71" : "#E74C3C");

                return interaction.editReply({
                    content: "",
                    embeds: [embed],
                    components: []
                });
            }
        }
    }
};
