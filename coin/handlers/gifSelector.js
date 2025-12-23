// ================================
// 📁 handlers/gifSelector.js
// ================================

// 여기 있는 GIF는 임시 예시 URL이야.
// 네가 원하는 GIF를 업로드하거나 온라인 GIF 링크로 교체 가능.

const GIFS = {
    up: "https://media.tenor.com/B2tp5IUBrhcAAAAM/up-arrow.gif",
    down: "https://media.tenor.com/Rm5k6VwB3tYAAAAM/down-arrow.gif",
    neutral: "https://media.tenor.com/2RZq0T5lCMsAAAAM/loading-loading-forever.gif"
};

/**
 * 📌 경제 흐름에 따라 GIF를 선택하는 함수
 * @param {number} diff - 금리 변화 값
 * @returns {string} GIF URL
 */
export function getTrendGif(diff) {
    if (diff > 0) return GIFS.up;
    if (diff < 0) return GIFS.down;
    return GIFS.neutral;
}
