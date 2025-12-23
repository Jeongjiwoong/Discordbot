// handlers/guestGame.js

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

/* ============================================
    UNDICI 안정화 (소켓 끊김 방지)
============================================ */
import { setGlobalDispatcher, Agent } from "undici";

setGlobalDispatcher(new Agent({
    keepAliveTimeout: 10000,
    keepAliveMaxTimeout: 15000
}));

/* ==========================
    wait helper
========================== */
function wait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

/* ==========================
    CATEGORY ICONS
========================== */
const CATEGORY_ICON = {
    normal: "👤",
    bad: "😡",
    weird: "🤪",
    rich: "💰",
    mystery: "❓️"
};

/* ==========================
    CATEGORY COLORS
========================== */
const CATEGORY_COLOR = {
    normal: "#3498db",
    bad: "#e74c3c",
    weird: "#9b59b6",
    rich: "#95a5a6",
    mystery: "#f1c40f"
};


/* =====================================================
    손님 맞이 UI (START)
===================================================== */
export async function startGuestGame(interaction, user) {
    try {
        // 안정적: 1회 시도 후 실패해도 흐름 깨지지 않게
        try {
            await interaction.deferUpdate();
        } catch { }

        const embed = new EmbedBuilder()
            .setTitle("👥 손님 맞이하기")
            .setDescription("정말 알바를 시작하시겠습니까?\n💳 비용: **100원 차감**")
            .setColor("#ffc107")
            .addFields({
                name: "💳 현재 잔액",
                value: `${user.balance.toLocaleString()}원`
            });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`GUEST_ACCEPT:${user.userId}`)
                .setLabel("예")
                .setStyle(ButtonStyle.Success),

            new ButtonBuilder()
                .setCustomId(`GUEST_DECLINE:${user.userId}`)
                .setLabel("아니요")
                .setStyle(ButtonStyle.Danger)
        );

        await interaction.editReply({
            embeds: [embed],
            components: [row]
        });

        return true;

    } catch (err) {
        console.error("❌ guest UI error", err);
        return false;
    }
}



/* =====================================================
    손님 알바 버튼 실행 (MAIN)
===================================================== */
export async function handleGuestButton(interaction) {
    try {

        try {
            await interaction.deferUpdate();
        } catch { }

        const [baseId] = interaction.customId.split(":");
        const userId = interaction.user.id;

        const user = await User.findOne({ userId }) || await User.create({ userId });


        /* ===========================
             알바 취소
        ============================ */
        if (baseId === "GUEST_DECLINE") {

            await interaction.editReply({
                content: "🚫 알바를 취소했습니다.",
                embeds: [],
                components: []
            });

            return true;
        }


        /* ===========================
             알바 승인
        ============================ */
        if (baseId === "GUEST_ACCEPT") {

            if (user.balance < 100) {
                await interaction.editReply({
                    content: "❌ 잔액 부족 (100원 필요)",
                    embeds: [],
                    components: []
                });
                return true;
            }

            user.balance -= 100;
            await user.save();


            /* ======================================
                로딩 연출 (안정 버전)
            ====================================== */

            const embed = new EmbedBuilder()
                .setTitle("⏳ 알바 중...")
                .setDescription("손님을 기다리는 중...")
                .setColor("#F1C40F");

            await interaction.editReply({ embeds: [embed], components: [] });

            await wait(900);
            embed.setDescription("🔔 손님이 들어왔습니다.");
            await interaction.editReply({ embeds: [embed] });

            await wait(1000);
            embed.setDescription("👣 손님이 계산대로 다가옵니다...");
            await interaction.editReply({ embeds: [embed] });

            await wait(700);
            embed.setDescription("😊 어서오세요!");
            await interaction.editReply({ embeds: [embed] });



            /* ======================================
                실제 손님 이벤트
            ====================================== */
            const event = pickGuestEvent();

            user.balance += event.delta;

            if (!user.guestEventsSeen) user.guestEventsSeen = [];
            if (!user.guestEventsSeen.includes(event.id)) {
                user.guestEventsSeen.push(event.id);
            }

            await user.save();


            const icon = CATEGORY_ICON[event.categoryKey] || "👤";
            const color = CATEGORY_COLOR[event.categoryKey] || "#ffffff";


            const result = new EmbedBuilder()
                .setTitle(`${icon} ${event.categoryLabel}`)
                .setDescription(event.text)
                .addFields(
                    { name: "💸 금액 변화", value: `${event.delta >= 0 ? "+" : ""}${event.delta.toLocaleString()}원`, inline: true },
                    { name: "💰 현재 잔액", value: `${user.balance.toLocaleString()}원`, inline: true }
                )
                .setColor(color);

            await interaction.editReply({ embeds: [result] });


            /* ======================================
                로그 저장
            ====================================== */
            try {
                await logAlba(interaction, user, event.delta, user.balance, event.text);
            } catch (err) {
                console.error("로그 저장 오류", err);
            }


            /* ======================================
                업적 체크
            ====================================== */
            const unlocked = await checkAchievement(
                userId,
                interaction,
                { event: "alba", balance: user.balance }
            );

            if (unlocked) {
                result.addFields({
                    name: "🏆 신규 업적 달성",
                    value: `✨ **${unlocked.name}**`
                });

                await interaction.editReply({ embeds: [result] });
            }

            return true;
        }

        return false;

    } catch (err) {
        console.error("❌ guestButton Error", err);
        return false;
    }
}
