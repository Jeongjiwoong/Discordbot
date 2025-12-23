import User from "../schema/User.js";
import {
    getTransferInteraction,
    clearTransferWaiting,
    isTransferWaiting,
    getTransferState        // 🔥 추가
} from "./transferState.js";
import { EmbedBuilder } from "discord.js";
import { sendBankMain } from "./bankMain.js";


export async function handleTransferMessage(message) {

    if (message.author.bot) return;

    const senderId = message.author.id;

    // 송금 대기 상태가 아니면 처리 X
    if (!isTransferWaiting(senderId)) return;

    // 📌 송금 시작한 채널 확인
    const state = getTransferState(senderId);

    // 🔥 저장된 채널과 일치하지 않으면 무시
    if (!state || message.channelId !== state.channelId) return;

    const interaction = getTransferInteraction(senderId);


    // 🔍 UI embed 메시지 탐색
    const bankMsg = [...message.channel.messages.cache.values()]
        .reverse()
        .find(
            m =>
                m.author.bot &&
                m.embeds?.length > 0 &&
                m.interaction?.user?.id === senderId
        );

    if (!bankMsg) {
        console.log("❌ UI 메시지를 찾지 못해 업데이트 불가.");
        return;
    }

    // ------------------ 입력 파싱 ------------------
    const match = message.content.match(/<@!?(\d+)>\s+([\d,]+)/);
    if (!match) return;

    const receiverId = match[1];
    const amount = parseInt(match[2].replace(/,/g, ""), 10);

    if (!amount || amount <= 0 || receiverId === senderId) return;

    // ------------------ DB 처리 ------------------    
    const sender = await User.findOne({ userId: senderId }) || await User.create({ userId: senderId });
    const receiver = await User.findOne({ userId: receiverId }) || await User.create({ userId: receiverId });

    if (sender.balance < amount) return;

    sender.balance -= amount;
    receiver.balance += amount;

    sender.transactions.push({
        type: "transfer-send",
        to: receiverId,
        amount,
        timestamp: new Date()
    });

    receiver.transactions.push({
        type: "transfer-receive",
        from: senderId,
        amount,
        timestamp: new Date()
    });

    await sender.save();
    await receiver.save();

    clearTransferWaiting(senderId);


    // ------------------ 송금 완료 UI 생성 ------------------
    const embed = new EmbedBuilder()
        .setColor("#00AEEF")
        .setTitle("💸 송금 완료")
        .setDescription(`📨 <@${receiverId}>에게 송금 완료!`)
        .addFields(
            { name: "💰 송금 금액", value: `${amount.toLocaleString()}원`, inline: true },
            { name: "💳 남은 잔액", value: `${sender.balance.toLocaleString()}원`, inline: true }
        )
        .setTimestamp();


    // ------------------ 기존 UI 업데이트 ------------------
    await bankMsg.edit({
        embeds: [embed],
        components: []
    });

    setTimeout(() => {
        sendBankMain(bankMsg.interaction);
    }, 1500);
}
