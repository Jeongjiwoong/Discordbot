import { GUEST_POOLS } from "../handlers/손님이벤트.js";

export function checkCondition(achievement, user, context = {}) {

    const cond = achievement.condition;

    switch (cond.type) {

        // 1️⃣ 저축 조건
        case "saving_range": {
            const min = cond.min ?? 0;
            const max = cond.max ?? Infinity;
            return (user.saving?.amount ?? 0) >= min && (user.saving?.amount ?? 0) <= max;
        }

        // 2️⃣ 단일 손님 업적
        case "guest_event_single":
            return user.guestEventsSeen?.includes(cond.id);

        // 3️⃣ 손님 카테고리 그룹 업적
        case "guest_event_group": {
            const pool = GUEST_POOLS.find(p => p.key === cond.key);
            if (!pool) return false;
            const required = pool.events.map(e => e.id);
            return required.every(id => user.guestEventsSeen?.includes(id));
        }

        // 4️⃣ streak 조건
        case "streak":
            return (user.streaks?.[cond.action] ?? 0) >= cond.min;

        // 5️⃣ 누적 행동 카운트
        case "counter":
            return (user.counters?.[cond.action] ?? 0) >= cond.min;

        // 6️⃣ 반응속도
        case "reaction_speed":
            return context.reactionTime && context.reactionTime <= cond.maxMs;

        // 7️⃣ 하루 통계 기반
        case "day_stat":
            return user.todayStats?.profitOnly === cond.profit_only;

        // 8️⃣ 특정 이벤트 기반
        case "trigger":
            return context.event === cond.event;

        // 9️⃣ 최소 금액 송금
        case "transfer":
            return context.lastTransferAmount >= cond.min;

        // 🔟 누적 송금 업적
        case "transfer_total":
            return (user.transferTotal ?? 0) >= cond.min;

        // 11️⃣ 로또 구매
        case "lotto_buy":
            return context.event === "lotto_buy";

        // 12️⃣ 로또 당첨
        case "lotto_win":
            return context.lastWinningAmount >= (cond.min ?? 1);

        // 13️⃣ 출석 횟수 조건
        case "attendance":
            return (user.attendanceCount ?? 0) >= cond.min;

        // 14️⃣ 연속 출석
        case "attendance_streak":
            return (user.attendanceStreak ?? 0) >= cond.min;

        // 15️⃣ 새벽 플레이업적
        case "time_based": {
            if (!context.time) return false;
            const now = Number(context.time.replace(":", ""));
            const from = Number(cond.from.replace(":", ""));
            const to = Number(cond.to.replace(":", ""));
            return now >= from && now <= to;
        }

        // 16️⃣ 히든 조건
        case "secret":
            return checkSecretCondition(cond, user, context);

        default:
            return false;
    }
}


// 숨겨진 업적 처리
function checkSecretCondition(cond, user, context) {

    if (cond.trigger && context.event === cond.trigger) return true;

    if (cond.action) {
        return (user.secretCounters?.[cond.action] ?? 0) >= cond.min;
    }

    if (cond.track && cond.count) {
        const tracked = user.secretTrack?.[cond.track] ?? 0;
        return tracked >= cond.count;
    }

    return false;
}
