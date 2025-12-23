export function getCreditGrade(score) {
    if (score >= 1000) return "SSS";
    if (score >= 900) return "SS";
    if (score >= 700) return "S";
    if (score >= 500) return "A";
    if (score >= 350) return "B";
    if (score >= 200) return "C";
    if (score >= 100) return "D";
    return "F";
}

export async function updateCredit(user, change, reason = "unknown") {

    user.credit.score = Math.max(0, user.credit.score + change);
    user.credit.grade = getCreditGrade(user.credit.score);

    user.transactions.push({
        type: "credit",
        amount: change,
        partner: reason,
        timestamp: new Date()
    });

    await user.save();
}
