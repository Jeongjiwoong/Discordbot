// ================================
// 📁 handlers/economy/dailyInterest.js
// ================================

import fs from "fs";
import User from "../schema/User.js";

// 🌍 글로벌 금리 (시스템 유지)
let globalSavingRate = 0.025; // 2.5%
let globalLoanRate = 0.072;   // 7.2%

// 🎲 랜덤 변동 함수 (금리 흔들림 계산)
function getRandomRate(current, min, max) {
    let delta = (Math.random() - 0.5) / 100; // ±0.5% 변동
    let newRate = current + delta;
    return Math.min(max, Math.max(min, newRate));
}

// 🧾 금리 로그 저장 (최근 7일 유지)
function logInterestRates(saving, loan) {
    const file = "./data/interestHistory.json";

    if (!fs.existsSync("./data")) fs.mkdirSync("./data");
    if (!fs.existsSync(file)) fs.writeFileSync(file, "[]");

    const history = JSON.parse(fs.readFileSync(file, "utf8"));

    history.push({
        date: new Date().toISOString().split("T")[0],
        saving,
        loan
    });

    // 최근 7일만 유지
    while (history.length > 7) history.shift();

    fs.writeFileSync(file, JSON.stringify(history, null, 2));
}

// 💼 매일 적용되는 금리 시스템
export async function processDailyInterest() {

    // (1) 이전 금리 저장
    const previousRates = getEconomyRates();

    // (2) 금리 업데이트
    globalSavingRate = getRandomRate(globalSavingRate, 0.01, 0.20);
    globalLoanRate = getRandomRate(globalLoanRate, 0.02, 0.30);

    // (3) 금리 기록 저장 (그래프 사용)
    logInterestRates(globalSavingRate, globalLoanRate);

    // (4) 모든 유저에게 이자 반영
    const users = await User.find();

    for (const user of users) {

        // 💰 예금 이자 지급
        if (user.saving?.amount > 0) {
            const interest = Math.floor(user.saving.amount * globalSavingRate / 365);
            user.saving.amount += interest;

            user.transactions.push({
                type: "SAVING_INTEREST",
                amount: interest,
                timestamp: new Date()
            });
        }

        // 💳 대출 이자 부과
        if (user.loan?.amount > 0) {
            const loanIncrease = Math.floor(user.loan.amount * globalLoanRate / 365);
            user.loan.amount += loanIncrease;

            user.transactions.push({
                type: "LOAN_INTEREST",
                amount: loanIncrease,
                timestamp: new Date()
            });
        }

        await user.save();
    }

    console.log(`📈 금리 갱신 완료 → Saving=${globalSavingRate.toFixed(4)}, Loan=${globalLoanRate.toFixed(4)}`);

    return {
        previousRates,
        newRates: getEconomyRates()
    };
}

// 📌 외부 사용용 금리 Getter
export function getEconomyRates() {
    return {
        saving: globalSavingRate,
        loan: globalLoanRate
    };
}


// 🧾 경제 리포트 데이터 생성 (VIP/일반 뉴스에서 사용)
export function getDailyEconomyReport(previousRates) {
    const current = getEconomyRates();

    return {
        saving: current.saving,
        loan: current.loan,
        savingDiff: (current.saving - previousRates.saving) * 100,
        loanDiff: (current.loan - previousRates.loan) * 100
    };
}
