// handlers/economyTools.js

// rate: 현재 금리
// min / max: 허용되는 최소/최대
export function getRandomRate(current, min, max) {
    // -0.03 ~ +0.03 사이 랜덤 변화
    const delta = (Math.random() * 0.06) - 0.03;
    let next = current + delta;

    if (next < min) next = min;
    if (next > max) next = max;

    // 소수점 4자리까지
    return Math.round(next * 10000) / 10000;
}
