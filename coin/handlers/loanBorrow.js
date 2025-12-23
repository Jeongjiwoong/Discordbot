// =========================================
// loanBorrow.js — FINAL STABLE VERSION
// =========================================

import User from "../schema/User.js";
import { updateCredit } from "./creditSystem.js";
import { updateVip } from "../handlers/vipSystem.js";
import { getEconomyRates } from "./dailyInterest.js";
import { EmbedBuilder } from "discord.js";
import { openLoanMenu } from "./loanMenu.js";

const loanWait = new Map();


// ===============================
// 빠른 애니메이션
// ===============================
async function animateNumber(msg, embed, targetField, start, end, duration = 900) {
    const steps = 12;
    const step = (end - start) / steps;

    for (let i = 0; i <= steps; i++) {
        const v = Math.floor(start + step * i);

        embed.data.fields = embed.data.fields.map(f =>
            f.name.includes(targetField) ? { ...f, value: `${v.toLocaleString()}원` } : f
        );

        await msg.edit({ embeds: [embed] }).catch(() => { });
        await new Promise(r => setTimeout(r, duration / steps));
    }
}



// ===============================
// 대출 입력 요청
// ===============================
export async function requestLoanInput(interaction) {

    if (!interaction.replied && !interaction.deferred) {
        await interaction.deferUpdate().catch(() => { });
    }

    const uiMsg = await interaction.fetchReply().catch(() => null);

    loanWait.set(interaction.user.id, { interaction, uiMsg });

    return interaction.followUp({
        content: "💵 **빌릴 금액을 입력하세요. (예: 20000)**",
        flags: 64 // ephemeral
    });
}



// ===============================
// 입력 처리 → 실행 + UI 업데이트
// ===============================
export async function handleLoanInput(message) {
    const session = loanWait.get(message.author.id);
    if (!session) return;
    loanWait.delete(message.author.id);

    const { interaction, uiMsg } = session;

    const amount = Number(message.content.replace(/[^0-9]/g, ""));
    await message.delete().catch(() => { });

    if (!amount || amount < 1000)
        return interaction.followUp({ content: "⚠ 최소 대출 금액은 **1,000원**입니다.", flags: 64 });

    let user = await User.findOne({ userId: message.author.id }) || await User.create({ userId: message.author.id });

    const beforeLoan = user.loan.amount || 0;
    const beforeBalance = user.balance;

    // 대출 한도 계산
    const collateral = Math.max(beforeBalance - beforeLoan, 0);
    const maxLoan = collateral * 2;
    const remaining = maxLoan - beforeLoan;

    if (amount > remaining)
        return interaction.followUp({ content: `⚠ 최대 가능 금액: **${remaining.toLocaleString()}원**`, flags: 64 });


    // ===============================
    // 대출 처리
    // ===============================
    const rates = getEconomyRates();
    user.loan.amount += amount;
    user.loan.interestRate = rates.loan;
    user.loan.lastBorrowDate = new Date();
    user.balance += amount;

    await user.save();

    // 신용 점수 적용 (-50)
    let creditResult = await updateCredit(user, -50, "loan request");
    if (creditResult === undefined || creditResult === null) creditResult = -50;

    // VIP 갱신
    await updateVip(user);


    // ===============================
    // 📨 Toast 알림 (3초 후 삭제)
    // ===============================
    const toast = await interaction.followUp({
        content:
            `💳 **대출 완료!**\n\n` +
            `📌 지급 금액: **${amount.toLocaleString()}원**\n` +
            `⚠ 신용 점수 변화: **${creditResult}점**`,
        flags: 0
    });

    setTimeout(() => toast.delete().catch(() => { }), 1500);


    // ===============================
    // 기존 임베드 수정 (잔액/대출액 반영)
    // ===============================
    if (!uiMsg) return;

    const embed = new EmbedBuilder(uiMsg.embeds[0].data);

    embed.data.fields = embed.data.fields.map(f => {
        if (f.name.includes("📌")) return f;

        if (f.name.includes("현재 대출"))
            return { name: "📌 현재 대출금", value: `${beforeLoan.toLocaleString()}원`, inline: true };

        if (f.name.includes("잔액"))
            return { name: "💰 잔액", value: `${beforeBalance.toLocaleString()}원`, inline: true };

        return f;
    });

    await uiMsg.edit({ embeds: [embed] }).catch(() => { });



    // ===============================
    // 애니메이션 적용
    // ===============================
    await animateNumber(uiMsg, embed, "대출", beforeLoan, user.loan.amount);
    await animateNumber(uiMsg, embed, "잔액", beforeBalance, user.balance);

    setTimeout(() => openLoanMenu(interaction), 500);
}
