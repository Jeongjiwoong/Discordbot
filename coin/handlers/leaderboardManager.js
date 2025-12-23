// =======================================
// 📁 handlers/leaderboardManager.js
// 서버 금융 순위 계산 시스템
// =======================================

import User from "../schema/User.js";

/**
 * 자산 계산 함수 (중복 제거 목적)
 */
function calculateWealth(user) {
    return (
        (user.balance || 0) +
        (user.saving?.amount || 0) -
        (user.loan?.amount || 0)
    );
}

/**
 * 📌 특정 유저의 순위 반환
 */
export async function getLeaderboardRank(userId) {

    const users = await User.find();

    const leaderboard = users
        .map(u => ({
            userId: u.userId,
            totalWealth: calculateWealth(u)
        }))
        .sort((a, b) => b.totalWealth - a.totalWealth);

    const index = leaderboard.findIndex(u => u.userId === userId);

    return {
        position: index + 1,
        total: leaderboard.length,
        wealth: leaderboard[index]?.totalWealth || 0
    };
}

/**
 * 📌 전체 상위 랭킹 리스트 (Default: Top 10)
 */
export async function getFullLeaderboard(limit = 10) {

    const users = await User.find();

    return users
        .map(u => ({
            userId: u.userId,
            username: u.username || "Unknown",
            totalWealth: calculateWealth(u)
        }))
        .sort((a, b) => b.totalWealth - a.totalWealth)
        .slice(0, limit)
        .map((u, index) => ({
            rank: index + 1,
            ...u
        }));
}
