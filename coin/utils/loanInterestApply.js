// utils/applyLoanInterest.js
import User from "../schema/User.js";
import { getEconomyRates } from "../handlers/dailyInterest.js";

export async function applyLoanInterest(userId) {
    const user = await User.findOne({ userId });
    if (!user || user.loan.amount <= 0) return false;

    const now = new Date();
    const last = user.loan.lastInterestApplied ? new Date(user.loan.lastInterestApplied) : null;

    if (!last) {
        user.loan.lastInterestApplied = now;
        await user.save();
        return false;
    }

    const diffHours = Math.floor((now - last) / (1000 * 60 * 60));
    if (diffHours < 6) return false;

    const cycles = Math.floor(diffHours / 6);
    const { loan: rate } = getEconomyRates();

    const updatedLoan = Math.floor(user.loan.amount * Math.pow((1 + rate), cycles));
    const interest = updatedLoan - user.loan.amount;

    user.loan.amount = updatedLoan;

    user.transactions.push({
        type: "loan-interest",
        amount: interest,
        timestamp: now
    });

    user.loan.lastInterestApplied = new Date(last.getTime() + cycles * 6 * 60 * 60 * 1000);

    await user.save();
    return interest;
}
