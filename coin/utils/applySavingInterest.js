// utils/applySavingInterest.js
import User from "../schema/User.js";
import { getEconomyRates } from "../handlers/dailyInterest.js";

export async function applySavingInterest(userId) {
    const user = await User.findOne({ userId });
    if (!user || !user.saving.enabled || user.saving.amount <= 0) return false;

    const now = new Date();
    const last = user.saving.lastApplied ? new Date(user.saving.lastApplied) : null;

    if (!last) {
        user.saving.lastApplied = now;
        await user.save();
        return false;
    }

    const diffHours = Math.floor((now - last) / (1000 * 60 * 60));
    if (diffHours < 6) return false;

    const cycles = Math.floor(diffHours / 6);
    const { saving: rate } = getEconomyRates();

    const updatedAmount = Math.floor(user.saving.amount * Math.pow((1 + rate), cycles));
    const interest = updatedAmount - user.saving.amount;

    user.saving.amount = updatedAmount;

    user.transactions.push({
        type: "saving-interest",
        amount: interest,
        timestamp: now
    });

    user.saving.lastApplied = new Date(last.getTime() + cycles * 6 * 60 * 60 * 1000);

    await user.save();
    return interest;
}
