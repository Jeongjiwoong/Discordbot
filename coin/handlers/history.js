export async function recordTransaction(userId, type, amount, partner = null) {

    // 타입 매핑 표준화
    const map = {
        deposit: "saving",
        withdraw: "withdraw",
        send: "send",
        receive: "receive",
        interest: "interest",
        loan: "loan",
        repay: "repay"
    };

    const normalizedType = map[type] || type;

    const user = await User.findOne({ userId });

    if (!user) return;

    user.transactions.unshift({
        type: normalizedType,
        amount,
        partner,
        timestamp: new Date()
    });

    if (user.transactions.length > 100) {
        user.transactions = user.transactions.slice(0, 100);
    }

    await user.save();
}
