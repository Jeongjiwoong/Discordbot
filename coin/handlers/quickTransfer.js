import User from "../schema/User.js";
import {
    isTransferWaiting,
    getTransferState
} from "./transferState.js";

// 🔍 금액 해석 함수 (k, 천, 만, 억 포함)
function parseAmount(text) {
    text = text.replace(/,/g, "").trim();

    // 예: 5k → 5000
    if (/k$/i.test(text)) {
        return parseInt(text.replace(/k/i, "")) * 1000;
    }

    // 한국어 단위 처리
    if (text.includes("천")) return parseInt(text) * 1000;
    if (text.includes("만")) return parseInt(text) * 10000;
    if (text.includes("억")) return parseInt(text) * 100000000;

    return parseInt(text);
}

export async function handleQuickTransfer(message) {

    if (message.author.bot) return;

    const senderId = message.author.id;

    // 🔥 송금 대기 상태가 아니라면 무시
    if (!isTransferWaiting(senderId)) return;

    const state = getTransferState(senderId);

    // 🔥 시작 채널과 다르면 송금 불가
    if (!state || message.channelId !== state.channelId) return;


    const mentionedUser = message.mentions.users.first();
    if (!mentionedUser) return;

    // 메시지에서 금액 추출
    const messageParts = message.content.split(" ");
    const raw = messageParts[messageParts.length - 1];
    const amount = parseAmount(raw);

    // 정상 숫자 아님 → 무시
    if (!amount || isNaN(amount) || amount <= 0) return;

    const receiverId = mentionedUser.id;

    if (senderId === receiverId) {
        return message.reply("⚠️ 자기 자신에게 송금할 수 없습니다.");
    }

    let sender = await User.findOne({ userId: senderId });
    let receiver = await User.findOne({ userId: receiverId });

    if (!sender) sender = await User.create({ userId: senderId, username: message.author.username });
    if (!receiver) receiver = await User.create({ userId: receiverId, username: mentionedUser.username });

    if (sender.balance < amount) {
        return message.reply("❌ 잔액이 부족합니다.");
    }

    sender.balance -= amount;
    receiver.balance += amount;

    sender.logs = sender.logs || [];
    receiver.logs = receiver.logs || [];

    sender.logs.push({
        type: "send",
        to: receiverId,
        amount,
        date: new Date()
    });

    receiver.logs.push({
        type: "receive",
        from: senderId,
        amount,
        date: new Date()
    });

    await sender.save();
    await receiver.save();

    return message.reply(
        `💸 송금 완료!\n👉 <@${receiverId}>에게 **${amount.toLocaleString()}원** 전송했습니다.`
    );
}
