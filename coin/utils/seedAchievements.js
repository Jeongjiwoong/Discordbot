import Achievement from "../schema/Achievement.js";

export async function seedAchievements() {

    const achievements = [

        // -------------------------
        // 🧍 알바 / 손님 업적 (15)
        // -------------------------
        { id: "first_customer", name: "첫 근무", description: "처음 손님을 상대했다!", condition: { type: "guest_event_single", id: "normal_1" }, type: "guest_single", rarity: "common" },
        { id: "normal_master", name: "루틴 완성", description: "일반 손님을 모두 경험했다!", condition: { type: "guest_event_group", key: "normal" }, type: "guest_group", rarity: "rare" },
        { id: "bad_master", name: "멘탈은 강철", description: "진상 손님을 모두 상대했다!", condition: { type: "guest_event_group", key: "bad" }, type: "guest_group", rarity: "rare" },
        { id: "rich_master", name: "귀한 손님", description: "부자 손님을 모두 상대했다!", condition: { type: "guest_event_group", key: "rich" }, type: "guest_group", rarity: "epic" },
        { id: "weird_master", name: "세상은 넓다", description: "특이한 손님을 모두 경험했다!", condition: { type: "guest_event_group", key: "weird" }, type: "guest_group", rarity: "rare" },
        { id: "mystery_seen", name: "미스터리 제보자", description: "미스터리 손님을 1번 만났다!", condition: { type: "guest_event_single", id: "mystery_1" }, type: "guest_single", rarity: "epic" },

        // ❗히든 업적: guest 기반이므로 guest_single 유지 + rarity만 secret
        { id: "mystery_three", name: "도시 전설", description: "미스터리 손님을 3번 만났다!", condition: { type: "secret", count: 3, track: "mystery" }, type: "guest_single", rarity: "secret" },

        { id: "no_loss_10", name: "완벽한 대응", description: "연속 10번 알바에서 돈을 잃지 않았다!", condition: { type: "streak", action: "alba_profit", min: 10 }, type: "general", rarity: "rare" },

        // ❗ streak 기반 → general + 히든 이므로 rarity만 secret
        { id: "unlucky_day", name: "악몽의 날", description: "진상 손님 3회 연속 만남", condition: { type: "streak", action: "bad_customer", min: 3 }, type: "general", rarity: "secret" },

        { id: "event_50", name: "숙련된 알바생", description: "손님을 총 50명 상대했다.", condition: { type: "counter", action: "alba", min: 50 }, type: "general", rarity: "rare" },
        { id: "event_200", name: "편의점 상시 직원", description: "손님 200명 상대", condition: { type: "counter", action: "alba", min: 200 }, type: "general", rarity: "epic" },
        { id: "nicety", name: "친절한 알바생", description: "좋은 대응 10번 달성", condition: { type: "counter", action: "positive_reply", min: 10 }, type: "general", rarity: "rare" },

        // ❗ 반응속도 → general + rarity secret
        { id: "speed_worker", name: "손 빠른 알바", description: "버튼 3초 이내 입력", condition: { type: "reaction_speed", maxMs: 3000 }, type: "general", rarity: "secret" },

        { id: "perfect_day", name: "이 날은 전설이다", description: "하루 모든 알바가 이득!", condition: { type: "day_stat", profit_only: true }, type: "general", rarity: "secret" },
        { id: "never_give_up", name: "포기란 없다", description: "잔액 0원에서 다시 알바 시작", condition: { type: "trigger", event: "work_at_zero" }, type: "general", rarity: "rare" },

        // -------------------------
        // 💰 저축 업적 (10)
        // -------------------------
        { id: "saving_100k", name: "시작은 미약하나", description: "저축 100,000원 달성", condition: { type: "saving_range", min: 100000 }, type: "saving", rarity: "common" },
        { id: "saving_500k", name: "성장의 증거", description: "저축 500,000원 달성", condition: { type: "saving_range", min: 500000 }, type: "saving", rarity: "rare" },
        { id: "saving_1m", name: "슬슬 무거워진다", description: "저축 1,000,000원 달성", condition: { type: "saving_range", min: 1000000 }, type: "saving", rarity: "rare" },
        { id: "saving_5m", name: "중산층", description: "저축 5,000,000원 달성", condition: { type: "saving_range", min: 5000000 }, type: "saving", rarity: "epic" },
        { id: "saving_10m", name: "금융 지배자", description: "저축 10,000,000원 달성", condition: { type: "saving_range", min: 10000000 }, type: "saving", rarity: "legendary" },

        // -------------------------
        // 💸 송금 업적 (6)
        // -------------------------
        { id: "first_transfer", name: "첫 거래", description: "첫 송금 완료", condition: { type: "transfer", min: 1 }, type: "general", rarity: "common" },
        { id: "transfer_10k", name: "베푸는 자", description: "한 번에 10,000원 송금", condition: { type: "transfer", min: 10000 }, type: "general", rarity: "rare" },
        { id: "transfer_100k", name: "기부왕", description: "송금 100,000원 이상", condition: { type: "transfer", min: 100000 }, type: "general", rarity: "epic" },
        { id: "transfer_1m_total", name: "경제 순환", description: "총 송금액 1,000,000원 이상", condition: { type: "transfer_total", min: 1000000 }, type: "general", rarity: "epic" },

        // -------------------------
        // 🍀 로또 업적 (7)
        // -------------------------
        { id: "lotto_first", name: "첫 벤처", description: "로또 첫 구매", condition: { type: "lotto_buy" }, type: "general", rarity: "common" },
        { id: "lotto_win", name: "첫 당첨!", description: "로또 첫 당첨", condition: { type: "lotto_win", min: 1 }, type: "general", rarity: "rare" },

        // ❗ 이 업적만 히든 → type은 general로 유지
        { id: "lotto_big", name: "인생 역전", description: "100,000원 이상 당첨!", condition: { type: "lotto_win", min: 100000 }, type: "general", rarity: "secret" },

        { id: "lotto_10x", name: "도박 입문자", description: "로또 10회 구매", condition: { type: "counter", action: "lotto", min: 10 }, type: "general", rarity: "rare" },
        { id: "lotto_50x", name: "끈기있는 도박꾼", description: "로또 50회 구매", condition: { type: "counter", action: "lotto", min: 50 }, type: "general", rarity: "epic" },

        // -------------------------
        // 📅 출석 업적 (6)
        // -------------------------
        { id: "attend1", name: "출석 체크", description: "첫 출석!", condition: { type: "attendance", min: 1 }, rarity: "common", type: "general" },
        { id: "attend7", name: "1주 개근", description: "7일 연속 출석", condition: { type: "attendance_streak", min: 7 }, rarity: "rare", type: "general" },
        { id: "attend30", name: "한 달 개근", description: "30일 연속 출석", condition: { type: "attendance_streak", min: 30 }, rarity: "epic", type: "general" },
        { id: "nightshift", name: "새벽 근무자", description: "00:00~05:00 사이 출석", condition: { type: "time_based", from: "00:00", to: "05:00" }, rarity: "rare", type: "general" },

        // -------------------------
        // 🔥 히든 업적 (10)
        // -------------------------
        { id: "luck_999", name: "행운의 화신", description: "1% 확률 이벤트 당첨!", condition: { type: "secret", trigger: "luck" }, type: "general", rarity: "legendary" },

        { id: "bankrupt_back", name: "부활", description: "0원에서 100,000원 복귀", condition: { type: "secret", trigger: "bankrupt_recover" }, type: "general", rarity: "epic" },

        { id: "silent_worker", name: "조용한 근무", description: "메시지 없이 알바만 20회", condition: { type: "secret", action: "alba_only", min: 20 }, type: "general", rarity: "epic" }
    ];

    for (const data of achievements) {
        const exists = await Achievement.findOne({ id: data.id });

        if (!exists) {
            console.log(`📌 새 업적 등록됨 → ${data.name}`);
            await Achievement.create(data);
        } else {
            console.log(`⚠ 이미 존재 → ${data.name} (스킵됨)`);
        }
    }

    console.log("✅ 업적 등록 완료");
}
