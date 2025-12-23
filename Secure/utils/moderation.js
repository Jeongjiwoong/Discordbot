// moderation.js
import Warning from "../models/Warning.js";
import { logBan } from "../utils/log.js";   // ✅ 자동 차단 로그 연동!

const BAN_LIMIT = 5; // 누적 경고 5회 이상이면 밴 처리

/**
 * 경고 추가 + 밴 검사
 */
export async function addWarning(guildId, userId, reason = "사유 없음", guild = null) {
    let doc = await Warning.findOne({ guildId, userId });

    if (!doc) {
        doc = new Warning({
            guildId,
            userId,
            count: 1,
            lastReason: reason,
            updatedAt: new Date()
        });
    } else {
        doc.count += 1;
        doc.lastReason = reason;
        doc.updatedAt = new Date();
    }

    await doc.save();

    /* ================================
          ❗ 누적 경고 -> 자동 차단
    ================================= */
    if (guild && doc.count >= BAN_LIMIT) {
        try {
            const member = await guild.members.fetch(userId).catch(() => null);

            if (member && member.bannable) {
                await member.ban({
                    reason: `누적 경고 ${doc.count}회 초과 자동 차단`
                });

                console.log(`🔨 자동 BAN 적용됨: ${userId}`);

                /* 🔥 변경된 내용 DB 기록 */
                doc.lastReason = "경고 누적 자동 차단";
                await doc.save();

                /* 🔥 자동 차단 로그 채널 전송 */
                await logBan(guild, member, "경고 누적 초과", "auto");
            }
        } catch (err) {
            console.error("❌ BAN 처리 실패:", err);
        }
    }

    return doc;
}

/**
 * 경고 조회
 */
export async function getWarning(guildId, userId) {
    return Warning.findOne({ guildId, userId });
}

/**
 * 경고 1 감소
 */
export async function removeWarning(guildId, userId) {
    const doc = await Warning.findOne({ guildId, userId });
    if (!doc) return null;

    doc.count = Math.max(0, doc.count - 1);
    doc.updatedAt = new Date();

    await doc.save();
    return doc;
}

/**
 * 경고 초기화
 */
export async function resetWarning(guildId, userId) {
    const doc = await Warning.findOne({ guildId, userId });
    if (!doc) return null;

    doc.count = 0;
    doc.lastReason = "";
    doc.updatedAt = new Date();

    await doc.save();
    return doc;
}
