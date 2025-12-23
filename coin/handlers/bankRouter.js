// ==========================================
// bankRouter.js (FIXED: no more new messages)
// ==========================================

import User from "../schema/User.js";
import { sendAccountMenu } from "./accountMenu.js";
import { sendBankMain } from "./bankMain.js";
import { handleBalanceCheck } from "./balanceHandler.js";
import { setTransferWaiting } from "./transferState.js";
import { openHistoryMenu, handleHistoryButton } from "./historyMenu.js";

export async function handleBankButton(interaction) {

    let [baseId, ownerId] = interaction.customId.split(":");

    // 🔒 버튼 락
    if (ownerId && ownerId !== interaction.user.id) {
        if (!interaction.replied && !interaction.deferred)
            await interaction.reply({ content: "❌ 이 메뉴는 생성자만 사용할 수 있습니다.", ephemeral: true });
        return true;
    }

    const customId = baseId;

    switch (customId) {
        case "BANK_BALANCE":
            await handleBalanceCheck(interaction);
            return true;
        case "BANK_ACCOUNT":
            await sendAccountMenu(interaction);
            return true;

        case "BANK_REFRESH":
            await interaction.deferUpdate().catch(() => { });
            await sendBankMain(interaction);
            return true;

        case "BANK_TRANSFER":
            setTransferWaiting(interaction.user.id, interaction);
            await interaction.reply({
                content: `💸 **송금 모드 활성화!**
사용 방법:
\`\`\`
@유저 5000
\`\`\`
📌 입력하면 자동 적용됩니다.`,
                ephemeral: true
            });
            return true;

        case "BANK_HISTORY":
            await openHistoryMenu(interaction, 0);
            return true;

        case "BANK_BACK":
            await sendBankMain(interaction);
            return true;


        // ====== SAVING ======
        case "SAVING_ADD_5000":
            await modifySavingBalance(interaction, 5000);
            return true;

        case "SAVING_ADD_10000":
            await modifySavingBalance(interaction, 10000);
            return true;

        case "SAVING_INPUT":
            await requestSavingInput(interaction);
            return true;

        case "SAVING_WITHDRAW":
            await startWithdraw(interaction);
            return true;


        case "WITHDRAW_1000":
            await quickWithdraw(interaction, 1000);
            return true;

        case "WITHDRAW_5000":
            await quickWithdraw(interaction, 5000);
            return true;

        case "WITHDRAW_10000":
            await quickWithdraw(interaction, 10000);
            return true;


        // ====== LOAN ======
        case "LOAN_ADD":
        case "LOAN_BORROW":
            await requestLoanInput(interaction);
            return true;

        case "LOAN_REPAY":
        case "LOAN_PAY":
            await interaction.deferUpdate().catch(() => { });
            await requestRepayInput(interaction);
            return true;


        // ===== HISTORY =====
        case "HISTORY_NEXT":
        case "HISTORY_PREV":
            await handleHistoryButton(interaction);
            return true;

        default:
            return false;
    }
}


// ------------------------------------------------
//  🚫 ensure() 완전 무력화 (핵심 FIX)
// ------------------------------------------------
async function ensure(interaction) {
    // 버튼 기반 UI에서는 절대 reply/deferReply를 하지 않는다.
    return;
}


// ============================
// 💾 즉시 적용되는 적금 업데이트
// ============================
async function modifySavingBalance(interaction, amount) {
    const user = await User.findOne({ userId: interaction.user.id });

    if (user.balance < amount) {
        await interaction.reply({
            content: "❌ 잔액이 부족합니다!",
            ephemeral: true
        }).catch(() => { });
        return;
    }

    user.balance -= amount;
    user.saving.amount += amount;

    await user.save();

    // 기존 UI 메시지 업데이트
    await openSavingMenu(interaction);
    return;
}
