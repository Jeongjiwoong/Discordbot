import "dotenv/config";
import mongoose from "mongoose";
import fs from "fs";
import cron from "node-cron";
import {
    Client,
    Collection,
    GatewayIntentBits
} from "discord.js";

import { seedAchievements } from "./utils/seedAchievements.js";

// =========================
// Handlers
// =========================
import { handleTransferMessage } from "./handlers/messageTransfer.js";
import { handleButton } from "./handlers/interactionHandler.js";
import { handleBankButton } from "./handlers/bankRouter.js";
import { handleSavingInput } from "./handlers/savingMenu.js";
import { handleWithdrawMessage } from "./handlers/savingWithdraw.js";
import { handleLoanInput } from "./handlers/loanBorrow.js";
import { handleRepayInput } from "./handlers/loanRepay.js";
import { handleQuickTransfer } from "./handlers/quickTransfer.js";
import { handleAlbaInteraction } from "./handlers/albaInteraction.js";

// 🔥 폐기정리
import { handleStockButton } from "./handlers/stockGame.js";

// 🔥 상점 (기프티콘 포함)
import { handleShopInteraction } from "./handlers/ShopInteraction.js";

// 🔥 송금 상태
import {
    isTransferWaiting,
    getTransferState
} from "./handlers/transferState.js";

/* =========================
   Discord Client
========================= */
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.GuildMembers,
        GatewayIntentBits.MessageContent
    ]
});

client.commands = new Collection();
client.bankSession = new Map();

let mongoConnected = false;

/* =========================
   Slash 명령어 로딩
========================= */
const commandFiles = fs.readdirSync("./commands").filter(f => f.endsWith(".js"));

for (const file of commandFiles) {
    try {
        const command = await import(`./commands/${file}`);
        const raw = command.default;

        if (raw?.data?.name && raw?.execute) {
            client.commands.set(raw.data.name, raw);
            console.log(`🟢 Slash 등록: ${raw.data.name}`);
        } else {
            console.warn(`⚠ 구조 오류: ${file}`);
        }
    } catch (err) {
        console.error(`❌ Slash 로딩 실패: ${file}`, err);
    }
}

/* =========================
   MongoDB 연결
========================= */
async function connectDB() {
    if (mongoConnected) return;

    try {
        await mongoose.connect(process.env.MONGO_URI);
        mongoConnected = true;
        console.log("🗄️ MongoDB 연결 완료");

        await seedAchievements();
    } catch (err) {
        console.error("❌ MongoDB 연결 실패", err);
        process.exit(1);
    }
}

/* =========================
   Interaction Handler
========================= */
client.on("interactionCreate", async interaction => {

    /* =================================================
       🔥 [최우선] 폐기정리 버튼
    ================================================= */
    if (
        interaction.isButton() &&
        (
            interaction.customId.startsWith("STOCK_KEEP") ||
            interaction.customId.startsWith("STOCK_TRASH") ||
            interaction.customId.startsWith("STOCK_EAT")
        )
    ) {
        return handleStockButton(interaction);
    }

    /* =================================================
       🏪 상점 인터랙션 (상품목록 / 구매 / 기프티콘)
       👉 ownerId lock 전에 처리해야 함
    ================================================= */
    if (
        interaction.isButton() ||
        interaction.isStringSelectMenu()
    ) {
        if (await handleShopInteraction(interaction)) {
            return;
        }
    }

    /* =========================
       🔒 /은행 실행자 제한
    ========================= */
    if (interaction.isButton()) {
        const message = interaction.message;
        if (client.bankSession.has(message.id)) {
            const owner = client.bankSession.get(message.id);
            if (owner !== interaction.user.id) {
                return interaction.reply({
                    content: "❌ 이 메뉴는 실행자만 사용할 수 있습니다.",
                    ephemeral: true
                });
            }
        }
    }

    /* =========================
       🔐 ownerId lock
    ========================= */
    if (interaction.isButton()) {
        const [baseId, ownerId] = interaction.customId.split(":");
        if (ownerId && ownerId !== interaction.user.id) {
            return interaction.reply({
                content: "❌ 이 메뉴는 생성자 전용입니다.",
                ephemeral: true
            });
        }
        interaction.customId = baseId;
    }

    /* =========================
       ⛔ 알바 인터랙션
    ========================= */
    if (!interaction.isChatInputCommand()) {
        if (await handleAlbaInteraction(interaction)) return;
    }

    /* =========================
       기타 버튼
    ========================= */
    if (interaction.isButton()) {
        if (await handleBankButton(interaction)) return;
        return handleButton(interaction);
    }

    /* =========================
       Slash Command
    ========================= */
    if (interaction.isChatInputCommand()) {
        const cmd = client.commands.get(interaction.commandName);
        if (!cmd) return;

        try {
            const res = await cmd.execute(interaction, client);

            if (interaction.commandName === "은행") {
                const bankMsg = await interaction.fetchReply();
                client.bankSession.set(bankMsg.id, interaction.user.id);
            }

            return res;
        } catch (err) {
            console.error("❌ Slash 실행 오류", err);
        }
    }
});

/* =========================
   Message Handler
========================= */
client.on("messageCreate", async message => {
    if (message.author.bot) return;

    try {
        if (isTransferWaiting(message.author.id)) {
            const state = getTransferState(message.author.id);
            if (!state || message.channel.id !== state.channelId) return;
        }

        if (await handleRepayInput(message)) return;
        if (await handleLoanInput(message)) return;
        if (await handleSavingInput(message)) return;
        if (await handleWithdrawMessage(message)) return;
        if (await handleQuickTransfer(message)) return;
        if (await handleTransferMessage(message)) return;

    } catch (err) {
        console.error("❌ Message 처리 오류", err);
    }
});

/* =========================
   Graceful Shutdown
========================= */
async function shutdown(signal) {
    console.log(`🛑 종료 신호 수신: ${signal}`);

    try {
        if (mongoConnected) {
            await mongoose.disconnect();
            console.log("🗄️ MongoDB 연결 종료");
        }
    } catch (e) {
        console.error("Mongo 종료 중 오류", e);
    } finally {
        process.exit(0);
    }
}

process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);

/* =========================
   Start
========================= */
await connectDB();
await client.login(process.env.TOKEN);

console.log("🤖 Coin-Bot ONLINE (Fly.io)");