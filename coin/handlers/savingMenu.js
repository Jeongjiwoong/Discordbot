// handlers/savingMenu.js
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import User from "../schema/User.js";
import { getEconomyRates } from "./dailyInterest.js";
import { applySavingInterest } from "../utils/applySavingInterest.js";
import { sendBankMain } from "./bankMain.js";

export const savingInputWait = new Map();

async function animateNumber(message, embed, fieldName, from, to, duration = 300) {
    const steps = 10;
    const stepValue = (to - from) / steps;
    const interval = duration / steps;

    for (let i = 0; i <= steps; i++) {
        let newValue = Math.floor(from + stepValue * i);
        embed.data.fields = embed.data.fields.map(field =>
            field.name === fieldName
                ? { ...field, value: `${newValue.toLocaleString()}원` }
                : field
        );

        await message.edit({ embeds: [embed] }).catch(() => { });
        await new Promise(res => setTimeout(res, interval));
    }
}

export async function openSavingMenu(interaction) {
    // 이자 먼저 반영
    await applySavingInterest(interaction.user.id);

    const user = await getUser(interaction.user.id);
    const rates = await getEconomyRates();

    const nextInterestTime = user.saving.lastApplied
        ? new Date(new Date(user.saving.lastApplied).getTime() + 1000 * 60 * 60 * 6)
        : null;

    const remainingTime = nextInterestTime
        ? formatRemaining(nextInterestTime - Date.now())
        : "⏳ 첫 지급 대기 중";

    const estimatedInterest = Math.floor(user.saving.amount * rates.saving * 4);

    const embed = new EmbedBuilder()
        .setTitle("💰 저축 관리")
        .addFields(
            { name: "📦 보유 저축", value: `${user.saving.amount.toLocaleString()}원` },
            { name: "📈 적용 금리", value: `${(rates.saving * 100).toFixed(2)}%`, inline: true },
            { name: "📊 24시간 예상 이자", value: `+${estimatedInterest.toLocaleString()}원`, inline: true },
            { name: "⏱ 다음 이자까지", value: remainingTime }
        )
        .setFooter({ text: "이자는 오전 12시 / 오후 12시에 적용됩니다." })
        .setColor("#008E5B")
        .setTimestamp();

    const uid = interaction.user.id;

    const buttons = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`SAVING_ADD_5000:${uid}`).setLabel("+5,000").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`SAVING_ADD_10000:${uid}`).setLabel("+10,000").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId(`SAVING_INPUT:${uid}`).setLabel("📝 직접 입력").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId(`SAVING_WITHDRAW:${uid}`).setLabel("⬇ 출금").setStyle(ButtonStyle.Danger),
        new ButtonBuilder().setCustomId(`SAVING_BACK:${uid}`).setLabel("◀ 돌아가기").setStyle(ButtonStyle.Secondary),
    );

    const payload = { embeds: [embed], components: [buttons], content: null };

    // 🔁 버튼 상호작용이면 update, 이미 deferReply 된 상태면 editReply
    try {
        return await interaction.update(payload);
    } catch (err) {
        try {
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferReply().catch(() => { });
            }
            return await interaction.editReply(payload);
        } catch (e) {
            return;
        }
    }
}

// 🔥 돌아가기 버튼 처리
export async function handleSavingBack(interaction) {
    return sendBankMain(interaction); // 은행 메인으로 복귀
}

export async function handleSavingInput(message) {
    if (!savingInputWait.has(message.author.id)) return;
    savingInputWait.delete(message.author.id);

    const amount = Number(message.content.replace(/[^0-9]/g, ""));
    if (!amount || amount <= 0) return message.reply("⚠️ 올바른 금액을 입력해주세요.");

    const user = await getUser(message.author.id);

    if (user.balance < amount) return message.reply("❌ 잔액이 부족합니다.");

    const beforeBalance = user.balance;
    const beforeSaving = user.saving.amount;

    user.balance -= amount;
    user.saving.amount += amount;
    await user.save();

    const botMessage = [...message.channel.messages.cache.values()]
        .reverse()
        .find(m => m.author.bot && m.embeds.length);

    if (!botMessage) return message.reply("⚠ UI 메시지를 찾을 수 없습니다.");

    const embed = botMessage.embeds[0].toJSON();
    const newEmbed = new EmbedBuilder(embed).setFooter({ text: "✨ 저축 완료!" });

    botMessage.edit({ embeds: [newEmbed] });

    await animateNumber(botMessage, newEmbed, "📦 보유 저축", beforeSaving, user.saving.amount);

    await message.react("✅").catch(() => { });
}

export async function requestSavingInput(interaction) {
    savingInputWait.set(interaction.user.id, true);

    // 이건 "안내용 텍스트 메시지"라서, 굳이 기존 은행 임베드를 바꾸지 않고 별도 메시지 유지
    return interaction.reply({
        content: "📝 저축할 금액을 입력해주세요.\n예시: `15000`",
        ephemeral: false
    });
}

async function getUser(id) {
    return await User.findOne({ userId: id }) || await User.create({ userId: id });
}

function formatRemaining(ms) {
    if (ms <= 0) return "⚡ 지금 적용됨!";
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    return `${h}시간 ${m}분`;
}
