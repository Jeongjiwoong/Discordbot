// handlers/loanMenu.js
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import User from "../schema/User.js";
import { getEconomyRates } from "./dailyInterest.js";
import { applyLoanInterest } from "../utils/loanInterestApply.js";
import { requestLoanInput } from "./loanBorrow.js";
import { requestRepayInput } from "./loanRepay.js";
import { sendBankMain } from "./bankMain.js";

export async function openLoanMenu(interaction, keepReply = false) {
    // 🔥 이 함수는 이제 "기존 은행 메시지"를 업데이트하는 역할에 집중
    await applyLoanInterest(interaction.user.id);
    const user = await getUser(interaction.user.id);
    const rates = getEconomyRates();

    const loan = user.loan.amount || 0;
    const collateral = Math.max(user.balance - loan, 0);
    const maxLoan = collateral * 2;
    const remain = Math.max(maxLoan - loan, 0);

    const embed = new EmbedBuilder()
        .setTitle("💳 대출 메뉴")
        .setColor("#6A5ACD")
        .addFields(
            { name: "📌 현재 대출금", value: `${loan.toLocaleString()}원`, inline: true },
            { name: "💰 대출 가능 금액", value: `${remain.toLocaleString()}원`, inline: true },
            { name: "📉 이자율", value: `${(rates.loan * 100).toFixed(2)}%` }
        )
        .setFooter({ text: "📌 이자는 오전 12시 / 오후 12시에 반영됩니다." });

    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId("LOAN_ADD").setLabel("💵 대출하기").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("LOAN_REPAY").setLabel("💳 상환하기").setStyle(ButtonStyle.Primary),
        new ButtonBuilder().setCustomId("LOAN_BACK").setLabel("◀ 돌아가기").setStyle(ButtonStyle.Secondary)
    );

    const payload = { content: null, embeds: [embed], components: [row] };

    // 🔁 먼저 기존 메시지 update 시도
    try {
        return await interaction.update(payload);
    } catch (err) {
        // 이미 deferReply 된 상태 등에서는 editReply 사용
        try {
            if (!interaction.deferred && !interaction.replied) {
                await interaction.deferReply().catch(() => { });
            }
            return await interaction.editReply(payload);
        } catch (e) {
            // 마지막 안전장치: 실패해도 크래시는 막기
            return;
        }
    }
}

export async function handleLoanButtons(interaction) {
    // 여기서는 버튼 후속 액션(대출 입력/상환 입력/돌아가기)을 처리
    await interaction.deferUpdate().catch(() => { });

    if (interaction.customId === "LOAN_ADD") return requestLoanInput(interaction);
    if (interaction.customId === "LOAN_REPAY") return requestRepayInput(interaction);
    if (interaction.customId === "LOAN_BACK") return sendBankMain(interaction);
}

async function getUser(id) {
    return await User.findOne({ userId: id }) || await User.create({ userId: id });
}
