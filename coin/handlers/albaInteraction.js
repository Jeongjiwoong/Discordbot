// handlers/albaInteraction.js

import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} from "discord.js";

import User from "../schema/User.js";
import { pickGuestEvent } from "./손님이벤트.js";
import { logAlba } from "../utils/albaLogger.js";
import { checkAchievement } from "../utils/achievementSystem.js";
import { startStockGame } from "./stockGame.js";

/* =====================================================
    wait helper
===================================================== */
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/* =====================================================
    카테고리 아이콘
===================================================== */
const CATEGORY_ICON = {
    normal: "🙂",
    bad: "💢",
    weird: "🤨",
    rich: "💰",
    mystery: "❔"
};

/* =====================================================
    중복 실행 방지
===================================================== */
const working = new Set();

/* =====================================================
    Main Interaction
===================================================== */
export async function handleAlbaInteraction(interaction) {
    const userId = interaction.user.id;

    /* =========================
       SELECT MENU
    ========================= */
    if (interaction.isStringSelectMenu()) {

        const [baseId, ownerId] = interaction.customId.split(":");

        if (ownerId && ownerId !== userId) {
            return interaction.reply({
                content: "❌ 이 메뉴는 생성자만 사용할 수 있습니다.",
                ephemeral: true
            });
        }

        if (baseId !== "ALBA_SELECT") return false;

        const selected = interaction.values[0];
        const user =
            await User.findOne({ userId }) ||
            await User.create({ userId });

        /* 📦 폐기 정리 */
        if (selected === "stock") {
            return interaction.update({
                embeds: [
                    new EmbedBuilder()
                        .setTitle("📦 폐기 정리")
                        .setDescription(
                            "폐기 정리를 시작하려면 아래 버튼을 눌러주세요.\n\n" +
                            "⚠️ 진행 중에는 다른 알바를 할 수 없습니다."
                        )
                        .setColor("#F1C40F")
                ],
                components: [
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setCustomId(`START_STOCK:${userId}`)
                            .setLabel("📦 폐기 정리 시작")
                            .setStyle(ButtonStyle.Primary)
                    )
                ]
            });
        }

        /* 👥 손님 알바 */
        if (selected === "guest") {
            return interaction.update({
                embeds: [
                    new EmbedBuilder()
                        .setTitle("👥 손님 맞이하기")
                        .setDescription("알바를 시작하시겠습니까?\n\n💸 비용: **100원 차감**")
                        .addFields({
                            name: "💳 현재 잔액",
                            value: `${user.balance.toLocaleString()}원`
                        })
                        .setColor("#ffc107")
                ],
                components: [
                    new ActionRowBuilder().addComponents(
                        new ButtonBuilder()
                            .setCustomId(`GUEST_ACCEPT:${userId}`)
                            .setLabel("예")
                            .setStyle(ButtonStyle.Success),
                        new ButtonBuilder()
                            .setCustomId(`GUEST_DECLINE:${userId}`)
                            .setLabel("아니요")
                            .setStyle(ButtonStyle.Danger)
                    )
                ]
            });
        }

        return false;
    }

    /* =========================
       BUTTON
    ========================= */
    if (interaction.isButton()) {

        const [baseId, ownerId] = interaction.customId.split(":");

        if (ownerId && ownerId !== userId) {
            return interaction.reply({
                content: "❌ 이 버튼은 생성자만 사용할 수 있습니다.",
                ephemeral: true
            });
        }

        const user =
            await User.findOne({ userId }) ||
            await User.create({ userId });

        /* 📦 폐기 정리 시작 */
        if (baseId === "START_STOCK") {
            if (working.has(userId)) {
                return interaction.reply({
                    content: "⏳ 이미 알바 진행 중입니다.",
                    ephemeral: true
                });
            }

            working.add(userId);
            try {
                await startStockGame(interaction, user);
            } finally {
                working.delete(userId);
            }
            return true;
        }

        /* 👥 손님 알바 취소 */
        if (baseId === "GUEST_DECLINE") {
            return interaction.update({
                content: "🚫 알바를 취소했습니다.",
                embeds: [],
                components: []
            });
        }

        /* 👥 손님 알바 수락 */
        if (baseId === "GUEST_ACCEPT") {

            // ✅ 잔액 체크
            if (user.balance < 100) {
                return interaction.update({
                    content: "❌ 잔액이 부족합니다. (100원 필요)",
                    embeds: [],
                    components: []
                });
            }

            // ✅ 선차감
            user.balance -= 100;
            await user.save();

            await interaction.update({
                embeds: [
                    new EmbedBuilder()
                        .setTitle("⏳ 알바 중…")
                        .setDescription("손님을 기다리는 중입니다.")
                        .setColor("#F1C40F")
                ],
                components: []
            });

            await wait(800);

            const event = pickGuestEvent();
            user.balance += event.delta;
            await user.save();

            const icon = CATEGORY_ICON[event.category] || "👤";

            const result = new EmbedBuilder()
                .setTitle(`${icon} ${event.categoryLabel}`)
                .setDescription(event.text)
                .addFields(
                    {
                        name: "💸 금액 변화",
                        value: `${event.delta >= 0 ? "+" : ""}${event.delta.toLocaleString()}원`,
                        inline: true
                    },
                    {
                        name: "💳 현재 잔액",
                        value: `${user.balance.toLocaleString()}원`,
                        inline: true
                    }
                )
                .setColor(event.delta >= 0 ? "#2ecc71" : "#e74c3c");

            await interaction.editReply({ embeds: [result] });

            await logAlba(interaction, user, event.delta, user.balance, event.text);
            await checkAchievement(userId, interaction, { event: "alba" });

            return true;
        }
    }

    return false;
}
