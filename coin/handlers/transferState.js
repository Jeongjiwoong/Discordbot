// =============================
// 📌 송금 입력 상태 저장 시스템
// =============================

const transferState = new Map();

/**
 * 📌 송금 상태 활성화
 * @param {string} userId
 * @param {object} interaction
 */
export function setTransferWaiting(userId, interaction) {
    transferState.set(userId, {
        waiting: true,
        channelId: interaction.channelId, // 🔥 송금 시작 채널
        interaction,                     // ✅ 추가: 시작 interaction 저장
        timestamp: Date.now()
    });
}

/**
 * ✅ 추가: 송금 시작 당시 interaction 반환
 * messageTransfer.js에서 사용됨
 * @param {string} userId
 * @returns {object|null}
 */
export function getTransferInteraction(userId) {
    return transferState.get(userId)?.interaction || null;
}

/**
 * 📌 송금 대기 상태인지 확인
 * @param {string} userId
 * @returns {boolean}
 */
export function isTransferWaiting(userId) {
    return transferState.has(userId) && transferState.get(userId).waiting === true;
}

/**
 * 📌 송금 상태 정보 반환
 * @param {string} userId
 * @returns {object|null}
 */
export function getTransferState(userId) {
    return transferState.get(userId) || null;
}

/**
 * 📌 송금 상태 제거
 * @param {string} userId
 */
export function clearTransferWaiting(userId) {
    transferState.delete(userId);
}
