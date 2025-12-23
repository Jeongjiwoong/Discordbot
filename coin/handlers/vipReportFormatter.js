import { getTrendGif } from "./gifSelector.js";
import { generateChartURL } from "./chartGenerator.js";
import { getLeaderboardRank } from "./leaderboardManager.js";

export async function formatVipReport(report, dbUser) {

    const chartURL = await generateChartURL();
    const rank = await getLeaderboardRank(dbUser.userId);

    const nextSavingInterest = getRemainingTime(dbUser.saving.lastApplied);
    const nextLoanInterest = getRemainingTime(dbUser.loan.lastInterestApplied);

    const recommendation = generateFinanceAdvice(report, dbUser);

    return {
        title: `💎 VIP ECONOMIC INSIGHT`,
        gif: getTrendGif(report.savingDiff + report.loanDiff),
        content: `
📅 ${new Date().toLocaleDateString()} 금융 분석보고

━━━━━━━━━━━━━━━
📊 **시장 금리 변동**

💰 저축 금리: **${(report.saving * 100).toFixed(2)}%** ${report.savingDiff > 0 ? "📈 (+ 상승)" : "📉 (하락)"}
💳 대출 금리: **${(report.loan * 100).toFixed(2)}%** ${report.loanDiff > 0 ? "🔥 (부담 증가)" : "🧊 (완화)"}

━━━━━━━━━━━━━━━
⏳ 이자 적용 타이밍

💵 저축 이자 적용 → **${nextSavingInterest}**
💳 대출 이자 적용 → **${nextLoanInterest}**

━━━━━━━━━━━━━━━
👤 개인 금융 현황

• 순자산: **${(dbUser.balance + dbUser.saving.amount - dbUser.loan.amount).toLocaleString()}원**
• 저축: ${dbUser.saving.amount.toLocaleString()}원  
• 대출: ${dbUser.loan.amount.toLocaleString()}원  
• 신용점수: **${dbUser.credit.score}점 (${dbUser.credit.grade})**

━━━━━━━━━━━━━━━
🧠 추천 전략

${recommendation}

━━━━━━━━━━━━━━━
🏆 서버 순위 → **${rank.position}위 / ${rank.total}명**

> “기회는 관찰자 아닌 행동하는 자에게 온다.”
        `,
        image: chartURL
    };
}

function getRemainingTime(lastApplied) {
    if (!lastApplied) return "⏳ 첫 적용 대기 중";
    const next = new Date(lastApplied).getTime() + 6 * 60 * 60 * 1000;
    const diff = next - Date.now();
    if (diff <= 0) return "⚡ 지금 적용됨";
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);
    return `${h}시간 ${m}분 후`;
}

function generateFinanceAdvice(report, user) {
    if (report.saving > report.loan) return `📈 지금은 저축을 늘리기 좋은 구조입니다.`;
    if (user.loan.amount > user.saving.amount) return `⚠️ 대출 부담이 커지고 있습니다. 상환 우선 추천.`;
    return `🧊 시장이 안정적입니다. 유지 전략 권장.`;
}
