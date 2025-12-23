import User from "../schema/User.js";
import { EmbedBuilder } from "discord.js";
import { openSavingMenu } from "./savingMenu.js";

const withdrawWait = new Map();


// =============================
// 출금 시작
// =============================
export async function startWithdraw(interaction) {
    const user = await User.findOne({ userId: interaction.user.id });

    if (!user || !user.saving.enabled) {
        return interaction.reply({ content: "⚠️ 저축 계좌가 없습니다!", ephemeral: true });
    }

    if (user.saving.amount <= 0) {
        return interaction.reply({ content: "⚠️ 출금 가능한 금액이 없습니다!", ephemeral: true });
    }

    withdrawWait.set(interaction.user.id, interaction);

    return interaction.reply({
        content: "💬 출금할 금액을 입력하세요.\n예: `20000`",
        ephemeral: true
    });
}



// =============================
// 출금 메시지 입력 처리
// =============================
export async function handleWithdrawMessage(message) {
    if (message.author.bot) return;

    const session = withdrawWait.get(message.author.id);
    if (!session) return;

    withdrawWait.delete(message.author.id);
    message.delete().catch(() => { });

    const user = await User.findOne({ userId: message.author.id });
    const amount = parseInt(message.content.replace(/,/g, ""), 10);

    if (isNaN(amount) || amount <= 0) {
        return updateUI(session, "⚠ 올바른 금액을 입력하세요.");
    }

    if (amount > user.saving.amount) {
        return updateUI(session, "❌ 출금 가능한 금액보다 큽니다!");
    }

    // 데이터 수정
    const oldSaving = user.saving.amount;
    const oldBalance = user.balance;

    user.saving.amount -= amount;
    user.balance += amount;

    user.transactions.push({
        type: "saving-withdraw",
        amount,
        timestamp: new Date()
    });

    await user.save();

    // 애니메이션 embed 생성
    const embed = new EmbedBuilder()
        .setColor("#2ecc71")
        .setTitle("📤 출금 완료!")
        .setDescription(`💰 **${amount.toLocaleString()}원** 출금했습니다.`)
        .addFields(
            { name: "📦 남은 저축", value: "계산 중...", inline: true },
            { name: "💳 보유 잔액", value: "계산 중...", inline: true },
        )
        .setTimestamp();

    const msg = await safeEdit(session, { embeds: [embed], content: "", components: [] });

    // 숫자 증가 애니메이션 적용
    animateNumber(msg, oldSaving, user.saving.amount, oldBalance, user.balance);

    setTimeout(() => openSavingMenu(session), 2500);
}



// =============================
// 빠른 출금 버튼 처리
// =============================
export async function quickWithdraw(interaction, amount) {
    const user = await User.findOne({ userId: interaction.user.id });

    if (user.saving.amount < amount) {
        return interaction.reply({ content: "❌ 출금 가능한 금액이 부족합니다!", ephemeral: true });
    }

    const oldSaving = user.saving.amount;
    const oldBalance = user.balance;

    user.saving.amount -= amount;
    user.balance += amount;

    user.transactions.push({
        type: "saving-withdraw",
        amount,
        timestamp: new Date()
    });

    await user.save();

    const embed = new EmbedBuilder()
        .setColor("#2ecc71")
        .setTitle("📤 출금 완료!")
        .setDescription(`💰 **${amount.toLocaleString()}원** 출금했습니다.`)
        .addFields(
            { name: "📦 남은 저축", value: "계산 중...", inline: true },
            { name: "💳 보유 잔액", value: "계산 중...", inline: true },
        );

    const msg = await safeEdit(interaction, { embeds: [embed], components: [] });

    animateNumber(msg, oldSaving, user.saving.amount, oldBalance, user.balance);

    setTimeout(() => openSavingMenu(interaction), 5000);
}



// =============================
// UI 에러 메시지
// =============================
async function updateUI(interaction, text) {
    await safeEdit(interaction, { content: text, embeds: [], components: [] });
    setTimeout(() => openSavingMenu(interaction), 1500);
}



// =============================
// 안전한 메시지 수정
// =============================
async function safeEdit(target, payload) {
    try {
        if (target.update) return await target.update(payload);
        if (target.editReply) return await target.editReply(payload);
    } catch (_) { }

    const msg = await target.fetchReply().catch(() => null);
    if (msg) return await msg.edit(payload);

    return;
}


// =============================
// ★ 숫자 증가 애니메이션
// =============================
async function animateNumber(msg, oldSaving, newSaving, oldBalance, newBalance) {
    const steps = 15;
    const delay = 600;

    for (let i = 1; i <= steps; i++) {
        const curSaving = Math.floor(oldSaving + (newSaving - oldSaving) * (i / steps));
        const curBalance = Math.floor(oldBalance + (newBalance - oldBalance) * (i / steps));

        const embed = msg.embeds[0]
            .setFields(
                { name: "📦 남은 저축", value: `${curSaving.toLocaleString()}원`, inline: true },
                { name: "💳 보유 잔액", value: `${curBalance.toLocaleString()}원`, inline: true },
            );

        await msg.edit({ embeds: [embed] }).catch(() => { });
        await new Promise(r => setTimeout(r, delay));
    }
}
