import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import User from "../schema/User.js";

const pageCache = new Map(); // userId → current page

export async function openHistoryMenu(interaction, page = 0) {

    const user = await User.findOne({ userId: interaction.user.id }) || await User.create({ userId: interaction.user.id });

    const logs = user.transactions || [];

    const totalPages = Math.ceil(logs.length / 5) || 1;
    if (page >= totalPages) page = totalPages - 1;
    if (page < 0) page = 0;

    pageCache.set(interaction.user.id, page);

    const chunk = logs.slice(page * 5, page * 5 + 5);

    const embed = new EmbedBuilder()
        .setTitle("📜 거래내역")
        .setDescription(chunk.length > 0 ? "최근 거래 기록입니다." : "➖ 기록이 없습니다. ➖")
        .setColor("#E2B84B")
        .setFooter({ text: `페이지 ${page + 1} / ${totalPages}` })
        .setTimestamp();

    for (const log of chunk) {
        embed.addFields({
            name: formatLog(log),
            value: formatDate(log.timestamp)
        });
    }

    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("HISTORY_PREV")
            .setLabel("⬅ 이전")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page === 0),

        new ButtonBuilder()
            .setCustomId("HISTORY_NEXT")
            .setLabel("➡ 다음")
            .setStyle(ButtonStyle.Secondary)
            .setDisabled(page === totalPages - 1),

        new ButtonBuilder()
            .setCustomId("BANK_ACCOUNT")
            .setLabel("◀ 돌아가기")
            .setStyle(ButtonStyle.Primary)
    );

    return interaction.update({ embeds: [embed], components: [buttons] });
}


// ===== 버튼 페이지 이동 처리 =====
export async function handleHistoryButton(interaction) {
    const userId = interaction.user.id;
    const currentPage = pageCache.get(userId) || 0;

    if (interaction.customId === "HISTORY_NEXT") {
        return openHistoryMenu(interaction, currentPage + 1);
    }

    if (interaction.customId === "HISTORY_PREV") {
        return openHistoryMenu(interaction, currentPage - 1);
    }
}


// ===== 로그 텍스트 포맷 =====
function formatLog(log) {
    let icon = "📝";
    let text = "";

    switch (log.type) {
        case "saving": icon = "💰"; text = `저축 +${log.amount.toLocaleString()}원`; break;
        case "withdraw": icon = "⬇"; text = `출금 -${log.amount.toLocaleString()}원`; break;
        case "send": icon = "📤"; text = `송금 -${log.amount.toLocaleString()}원 → <@${log.partner}>`; break;
        case "receive": icon = "📥"; text = `입금 +${log.amount.toLocaleString()}원 ← <@${log.partner}>`; break;
        case "interest": icon = "📈"; text = `이자 +${log.amount.toLocaleString()}원`; break;
        case "loan": icon = "💳"; text = `대출 +${log.amount.toLocaleString()}원`; break;
        case "repay": icon = "🔄"; text = `상환 -${log.amount.toLocaleString()}원`; break;
    }

    return `${icon} ${text}`;
}


// ===== 날짜 포맷 =====
function formatDate(date) {
    const d = new Date(date);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");

    return `🕒 ${yyyy}-${mm}-${dd} ${hh}:${min}`;
}
