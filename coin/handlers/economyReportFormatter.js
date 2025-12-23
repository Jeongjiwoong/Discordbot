export function formatGeneralReport(report) {
    return {
        title: "📊 DISCO 금융 공시",
        content: `
📅 **${new Date().toLocaleDateString()} 기준 금융 발표**

💵 예금 금리: **${(report.saving * 100).toFixed(2)}%**
💳 대출 금리: **${(report.loan * 100).toFixed(2)}%**

📈 분석:
• 저축 금리: ${report.savingDiff > 0 ? "📈 상승세" : "📉 하락 또는 유지"}
• 대출 금리: ${report.loanDiff > 0 ? "🔥 상승 압력" : "🧊 완화 흐름"}

📌 본 자료는 자동 분석 시스템에 의해 생성되었습니다.
        `,
        gif: report.savingDiff + report.loanDiff > 0
            ? "https://example.com/uptrend.gif"
            : "https://example.com/downtrend.gif"
    };
}
