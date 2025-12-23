import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle
} from "discord.js";

import User from "../schema/User.js";
import StockItem from "../models/StockItem.js";
import { logAlba } from "../utils/albaLogger.js";
import { checkAchievement } from "../utils/achievementSystem.js";

/* =====================================================
    util
===================================================== */
function wait(ms) {
    return new Promise(r => setTimeout(r, ms));
}

function randomInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getTodayDateOnly() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatExpiry(expiryDate, offsetDays) {
    const y = expiryDate.getFullYear();
    const m = String(expiryDate.getMonth() + 1).padStart(2, "0");
    const d = String(expiryDate.getDate()).padStart(2, "0");

    let label = "오늘까지";
    if (offsetDays > 0) label = `D+${offsetDays}`;
    else if (offsetDays < 0) label = `D${offsetDays}`;

    return `${y}-${m}-${d} (${label})`;
}

/* =====================================================
    DB 상품 랜덤
===================================================== */
async function pickItemFromDB() {
    const count = await StockItem.countDocuments();
    if (count === 0) return null;
    return StockItem.findOne().skip(Math.floor(Math.random() * count));
}

/* =====================================================
    상태 저장 (message.id 기준)
===================================================== */
const stockState = new Map();

/* =====================================================
    폐기 정리 시작 (로딩 → 최종 UI)
===================================================== */
export async function startStockGame(interaction, user) {

    await interaction.update({
        embeds: [
            new EmbedBuilder()
                .setTitle("📦 폐기 정리 호출")
                .setDescription("상품 확인 요청을 보냈습니다.\n점장님 응답 대기 중… 🛎️")
                .setColor("#F1C40F")
        ],
        components: []
    });

    const msg = await interaction.fetchReply();

    await wait(800);

    await msg.edit({
        embeds: [
            new EmbedBuilder()
                .setTitle("📦 폐기 정리 호출")
                .setDescription("냉장고 문을 살짝 열었습니다.\n차가운 공기가 스멀스멀 나옵니다… 🧊")
                .setColor("#F1C40F")
        ]
    });

    await wait(900);

    await msg.edit({
        embeds: [
            new EmbedBuilder()
                .setTitle("📦 폐기 정리 호출")
                .setDescription("상품 유통기한을 확인 중입니다… 🔍")
                .setColor("#F1C40F")
        ]
    });

    await wait(900);

    const today = getTodayDateOnly();
    const offset = randomInt(-4, 4);

    const expiry = new Date(today);
    expiry.setDate(expiry.getDate() + offset);

    const expired = expiry < today;

    const item = await pickItemFromDB();
    if (!item) {
        return msg.edit({
            content: "⚠️ 상품 DB가 비어있습니다.",
            embeds: [],
            components: []
        });
    }

    stockState.set(msg.id, { expired, item });

    const stockEmbed = new EmbedBuilder()
        .setTitle("📦 폐기 정리")
        .setDescription("상품을 어떻게 처리할까요?")
        .addFields(
            { name: "상품", value: `${item.emoji} ${item.name}`, inline: true },
            { name: "유통기한", value: formatExpiry(expiry, offset), inline: true },
            {
                name: "상태",
                value: expired
                    ? "⚠️ 이미 유통기한이 지난 상품입니다."
                    : "✅ 아직 유통기한이 남은 상품입니다."
            },
            {
                name: "💸 기본 비용",
                value: "진열/폐기: -100원\n알바생 먹기: -150원"
            }
        )
        .setFooter({ text: "버튼은 한 번만 선택할 수 있습니다." })
        .setColor(expired ? "#e74c3c" : "#2ecc71");

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("STOCK_KEEP")
            .setLabel("진열대 두기 (-100)")
            .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
            .setCustomId("STOCK_TRASH")
            .setLabel("폐기하기 (-100)")
            .setStyle(ButtonStyle.Danger),
        new ButtonBuilder()
            .setCustomId("STOCK_EAT")
            .setLabel("알바생 먹기 (-150)")
            .setStyle(ButtonStyle.Success)
    );

    await msg.edit({
        embeds: [stockEmbed],
        components: [row]
    });
}

/* =====================================================
    버튼 처리
===================================================== */
export async function handleStockButton(interaction) {

    await interaction.deferUpdate();

    const state = stockState.get(interaction.message.id);
    if (!state) return;

    stockState.delete(interaction.message.id);

    const { expired, item } = state;
    const userId = interaction.user.id;

    const user =
        await User.findOne({ userId }) ||
        await User.create({ userId });

    let delta = 0;
    let title = "";
    let desc = "";
    let baseCost = 0;

    /* ===============================
       🧺 진열대 두기
    =============================== */
    if (interaction.customId === "STOCK_KEEP") {

        baseCost = 100;
        if (user.balance < baseCost) {
            return interaction.followUp({
                content: "❌ 잔액이 부족합니다. (100원 필요)",
                ephemeral: true
            });
        }

        delta = -baseCost;

        if (Math.random() * 100 < 86) {
            delta += randomInt(50, 250);
            title = "🧺 진열 완료";
            desc = "무난하게 진열을 마쳤습니다.";
        } else {
            delta -= -randomInt(50, 250);
            title = "⚠️ 표기 오류 적발";
            desc = "유통기한 표기 실수로 혼났습니다.";
        }
    }

    /* ===============================
       🗑 폐기하기
    =============================== */
    if (interaction.customId === "STOCK_TRASH") {

        baseCost = 100;
        if (user.balance < baseCost) {
            return interaction.followUp({
                content: "❌ 잔액이 부족합니다. (100원 필요)",
                ephemeral: true
            });
        }

        delta = -baseCost;

        if (Math.random() * 100 < 86) {
            delta -= -randomInt(50, 250);
            title = "🗑 아까운 폐기";
            desc = "괜히 버려서 손해를 봤습니다.";
        } else {
            delta += randomInt(150, 250);
            title = "📋 관리 우수";
            desc = "정확한 폐기로 칭찬받았습니다.";
        }
    }

    /* ===============================
       🍴 알바생 먹기
    =============================== */
    if (interaction.customId === "STOCK_EAT") {

        baseCost = 150;
        if (user.balance < baseCost) {
            return interaction.followUp({
                content: "❌ 잔액이 부족합니다. (150원 필요)",
                ephemeral: true
            });
        }

        delta = -baseCost;

        const roll = Math.random() * 100;

        if (roll < 50) {
            delta -= randomInt(50, 250);
            title = "👀 걸렸다!";
            desc = "몰래 먹다 들켰습니다.";
        } else if (roll < 90) {
            delta += randomInt(50, 250);
            title = "😋 아무 일 없었다";
            desc = "조용히 먹고 넘어갔습니다.";
        } else {
            delta += randomInt(200, 500);
            title = "🎁 행사 상품!";
            desc = "행사 대상으로 인정받아 보너스를 받았습니다.";
        }
    }

    user.balance += delta;
    await user.save();

    const resultEmbed = new EmbedBuilder()
        .setTitle(title)
        .setDescription(desc)
        .addFields(
            { name: "상품", value: `${item.emoji} ${item.name}`, inline: true },
            { name: "💸 기본 비용", value: `-${baseCost}원`, inline: true },
            {
                name: "💰 최종 변화",
                value: `${delta >= 0 ? "+" : ""}${delta.toLocaleString()}원`,
                inline: true
            },
            {
                name: "💳 현재 잔액",
                value: `${user.balance.toLocaleString()}원`,
                inline: false
            }
        )
        .setColor(delta >= 0 ? "#2ecc71" : "#e74c3c");

    await interaction.message.edit({
        embeds: [resultEmbed],
        components: []
    });

    await logAlba(interaction, user, delta, user.balance, `폐기정리:${item.name}`);
    await checkAchievement(userId, interaction, {
        event: "alba",
        balance: user.balance
    });
}
