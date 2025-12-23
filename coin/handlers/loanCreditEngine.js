import { updateCredit } from "./creditSystem.js";
import User from "../schema/User.js";

export async function processLoanRepayCredit(user, repayAmount) {

    const loanBefore = user.loan.amount + repayAmount;
    const loanPenalty = -15;

    if (loanBefore <= 0) return;

    // 1) 상환 비율 계산
    const repayRate = repayAmount / loanBefore;

    // 2) 기본 복구 점수
    let creditScore = Math.round((-loanPenalty) * repayRate);

    // 3) 연속 상환 보너스 계산
    const now = new Date();
    let streakBonus = 0;

    if (user.loan.lastRepayDate) {
        const daysSince = Math.floor((now - new Date(user.loan.lastRepayDate)) / 86400000);

        if (daysSince <= 1) streakBonus = 5;
        else if (daysSince <= 3) streakBonus = 3;
        else if (daysSince <= 7) streakBonus = 1;
    }

    creditScore += streakBonus;

    // 4) 조기 상환 보너스
    let fastBonus = 0;
    if (user.loan.createdAt) {
        const loanHeldDays = Math.floor((now - new Date(user.loan.createdAt)) / 86400000);

        if (loanHeldDays < 3) fastBonus = 7;
        else if (loanHeldDays < 7) fastBonus = 4;
        else if (loanHeldDays < 14) fastBonus = 2;
    }

    creditScore += fastBonus;

    // 5) 완전 상환 보너스
    if (repayRate === 1) {
        creditScore += 10;
    }

    // 기록 업데이트
    user.loan.lastRepayDate = now;
    await user.save();

    await updateCredit(user, creditScore, "대출 상환 보상 시스템 적용");

    return creditScore;
}
