// ============================
// loanRepay.js (FINAL ⛔ 오류 해결 버전)
// ============================

import User from "../schema/User.js";
import { updateCredit } from "./creditSystem.js";
import { updateVip } from "../handlers/vipSystem.js";
import { EmbedBuilder } from "discord.js";
import { openLoanMenu } from "./loanMenu.js";

const repayWait = new Map();

// 🔹 숫자 애니메이션 (UI 갱신)
async function animateNumber(message, embed, fieldName, from, to, duration = 300) {
    const steps = 10;
    const stepValue = (to - from) / steps;
    const interval = duration / steps;

    for (let i = 0; i <= steps; i++) {
        const value = Math.floor(from + stepValue * i);

        embed.data.fields = embed.data.fields.map(field =>
            field.name === fieldName ? { ...field, value: `${value.toLocaleString()}원` } : field
        );

        await message.edit({ embeds: [embed] }).catch(() => { });
        await new Promise(res => setTimeout(res, interval));
    }
}



// ============================
// 상환 입력 요청
// ============================
export async function requestRepayInput(interaction) {

    if (!interaction.replied && !interaction.deferred) {
        await interaction.deferUpdate().catch(() => { });
    }

    const uiMsg = await interaction.fetchReply().catch(() => null);

    repayWait.set(interaction.user.id, { uiMsg });

    return interaction.followUp({
        content: "💳 상환할 금액을 입력하세요.\n(예: `5000`)",
        flags: 64 // ephemeral
    });
}



// ============================
// 입력 처리
// ============================
export async function handleRepayInput(message) {
    const repaySession = repayWait.get(message.author.id);
    if (!repaySession) return;

    repayWait.delete(message.author.id);

    const amount = Number(message.content.replace(/[^0-9]/g, ""));
    await message.delete().catch(() => { });

    if (!amount || amount <= 0) return;

    const user = await User.findOne({ userId: message.author.id });
    if (!user) return;

    if (amount > user.loan.amount)
        return message.channel.send("❌ 남은 대출보다 큽니다.").then(m => setTimeout(() => m.delete(), 3000));

    if (amount > user.balance)
        return message.channel.send("❌ 잔액 부족!").then(m => setTimeout(() => m.delete(), 3000));


    // 기록 전 값 저장
    const beforeLoan = user.loan.amount;
    const beforeBalance = user.balance;

    if (!user.loan.originalAmount) user.loan.originalAmount = beforeLoan;

    // 금액 처리
    user.loan.amount -= amount;
    user.balance -= amount;

    const finished = user.loan.amount === 0;

    // ============================
    // 📌 신용 점수 계산
    // ============================
    const totalCreditPool = 50;
    const totalRepaid = user.loan.originalAmount - user.loan.amount;
    const repayRatio = totalRepaid / user.loan.originalAmount;

    if (repayRatio < 0.01 && !finished) {
        user.loan.repayProgress = repayRatio * 100;
        await user.save();
        return message.channel.send("📌 총 상환액이 아직 **1% 미만**입니다.").then(m => setTimeout(() => m.delete(), 3000));
    }

    const expectedCredit = Math.floor(totalCreditPool * repayRatio);
    const alreadyGiven = user.loan.creditReturned || 0;

    let creditReward = expectedCredit - alreadyGiven;
    if (finished) {
        creditReward += 10; // 완납 보너스
        user.loan.completed = true;
        user.loan.enabled = false;
    }

    user.loan.creditReturned = alreadyGiven + Math.max(creditReward, 0);
    user.loan.repayProgress = Math.min(repayRatio * 100, 100);

    await user.save();

    if (creditReward > 0) await updateCredit(user, creditReward, "loan repayment");
    await updateVip(user);

    // ============================
    // 완료 메시지 (3초 후 삭제)
    // ============================
    const notify = await message.channel.send(
        finished
            ? `🏆 **대출 완납! 🎉 (+${creditReward}점)**`
            : `✔ 상환 완료! (+${creditReward}점)`
    );

    setTimeout(() => notify.delete().catch(() => { }), 3000);


    // ============================
    // 기존 임베드 업데이트
    // ============================
    const embed = new EmbedBuilder()
        .setTitle("💳 대출 메뉴")
        .setColor(finished ? "#FFD700" : "#2ecc71")
        .addFields(
            { name: "📉 남은 대출", value: `${user.loan.amount.toLocaleString()}원`, inline: true },
            { name: "💰 잔액", value: `${user.balance.toLocaleString()}원`, inline: true },
            { name: "📊 상환률", value: `${user.loan.repayProgress.toFixed(1)}%` }
        );

    await repaySession.uiMsg.edit({ embeds: [embed] }).catch(() => { });

    // UI 애니메이션 적용 (잔액 → 대출 금액 순)
    await animateNumber(repaySession.uiMsg, embed, "💰 잔액", beforeBalance, user.balance);
    await animateNumber(repaySession.uiMsg, embed, "📉 남은 대출", beforeLoan, user.loan.amount);

    setTimeout(() => openLoanMenu(repaySession.uiMsg), 3500);
}
