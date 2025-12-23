import User from "../schema/User.js";
import {
    ActionRowBuilder,
    StringSelectMenuBuilder
} from "discord.js";

// ---------------------------
// 1차 선택 후: 재고 정리 행동 선택 메뉴
// ---------------------------
export async function showStockOptions(interaction) {

    const menu = new StringSelectMenuBuilder()
        .setCustomId("STOCK_ACTION")
        .setPlaceholder("📦 재고 정리 행동을 선택하세요.")
        .addOptions(
            {
                label: "판매하기",
                value: "sell",
                emoji: "💰",
                description: "상품을 판매해 이익을 보거나 손해를 본다."
            },
            {
                label: "폐기하기",
                value: "discard",
                emoji: "🗑️",
                description: "안전하게 폐기하지만 비용이 든다."
            },
            {
                label: "특수 행동",
                value: "etc",
                emoji: "✨",
                description: "예상치 못한 이벤트가 발생한다."
            }
        );

    const row = new ActionRowBuilder().addComponents(menu);

    // ⭐ 반드시 editReply로 통일 (update 사용 절대 금지)
    await interaction.editReply({
        content: "📦 **재고 정리 행동을 선택하세요!**",
        components: [row],
        embeds: []
    });
}

// ---------------------------
// 초기 진입 함수 (알바 메뉴에서 호출)
// ---------------------------
export async function runStockGame(interaction) {
    // 이미 albaInteraction에서 deferUpdate() 처리됨.
    return showStockOptions(interaction);
}


// ---------------------------
// 2차 선택 → 행동 수행
// ---------------------------
export async function runStockAction(interaction, action) {

    const userId = interaction.user.id;
    let user = await User.findOne({ userId });
    if (!user) user = await User.create({ userId });

    const rand = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

    // 유통기한: -7 ~ +3
    const expirationDays = Math.floor(Math.random() * 11) - 7;
    const isExpired = expirationDays < 0;

    let moneyChange = 0;
    let message = "";

    // --------------------------------
    // 행동 1: 판매하기
    // --------------------------------
    if (action === "sell") {
        let successRate, profitRange, lossRange;

        if (!isExpired) {
            successRate = 0.7;
            profitRange = [10, 30];
            lossRange = [5, 15];
        } else {
            successRate = 0.25;
            profitRange = [40, 70];
            lossRange = [20, 40];
        }

        const success = Math.random() < successRate;

        if (success) {
            moneyChange = rand(...profitRange);
            message = `💰 **판매 성공!** +${moneyChange}원`;
        } else {
            moneyChange = -rand(...lossRange);
            message = `❌ **판매 실패!** ${moneyChange}원`;
        }
    }

    // --------------------------------
    // 행동 2: 폐기하기
    // --------------------------------
    else if (action === "discard") {
        moneyChange = -rand(5, 20);
        message = `🗑️ **폐기 비용 발생** ${moneyChange}원`;
    }

    // --------------------------------
    // 행동 3: 특수 행동
    // --------------------------------
    else if (action === "etc") {
        const events = [
            { text: "알바생의 실수!", min: -40, max: -10 },
            { text: "수상한 손님에게 비싸게 팔림!", min: 30, max: 70 },
            { text: "아무 일도 일어나지 않았다.", min: 0, max: 0 }
        ];

        const event = events[Math.floor(Math.random() * events.length)];
        moneyChange = rand(event.min, event.max);

        message =
            `✨ **특수 이벤트 발생!**\n${event.text}\n` +
            `${moneyChange > 0 ? "+" : ""}${moneyChange}원`;
    }

    // --------------------------------
    // DB 업데이트
    // --------------------------------
    user.balance += moneyChange;
    user.transactions.push({
        type: action,
        amount: moneyChange,
        partner: null
    });
    await user.save();

    // --------------------------------
    // 결과 출력 (⭐ 반드시 editReply 사용)
    // --------------------------------
    await interaction.editReply({
        content: null,
        embeds: [
            {
                title: "📦 재고 정리 결과",
                description:
                    `유통기한: ${expirationDays}일 (${isExpired ? "지난 상품" : "정상 상품"})\n` +
                    `${message}\n\n` +
                    `💵 현재 잔액: ${user.balance}원`,
                color: 0xffde59
            }
        ],
        components: []
    });
}
