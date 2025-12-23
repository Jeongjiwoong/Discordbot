import "dotenv/config";
import fs from "fs";
import path from "path";
import mongoose from "mongoose";
import {
    Client,
    GatewayIntentBits,
    REST,
    Routes
} from "discord.js";
import http from "http";

/* ==================================
   기본 시작 로그
================================== */
console.log("🚀 Bot process starting...");
console.log("🔑 DISCORD_TOKEN exists?", !!process.env.DISCORD_TOKEN);
console.log("🧩 NODE_ENV:", process.env.NODE_ENV ?? "undefined");

/* ==================================
   Discord Client
================================== */
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
    ]
});

/* ==================================
   MongoDB 연결
================================== */
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("📦 MongoDB 연결 성공"))
    .catch(err => {
        console.error("❌ MongoDB 연결 실패", err);
        process.exit(1);
    });

/* ==================================
   커맨드 로딩
================================== */
client.commands = new Map();
const commands = [];

const commandsDir = path.join(process.cwd(), "commands");

for (const file of fs.readdirSync(commandsDir)) {
    if (!file.endsWith(".js")) continue;

    const cmd = (await import(`./commands/${file}`)).default;
    if (!cmd?.data?.name) continue;

    client.commands.set(cmd.data.name, cmd);
    commands.push(cmd.data.toJSON());
}

console.log(`📥 커맨드 로딩 완료 (${commands.length}개)`);

/* ==================================
   ⭐ 실행 가능한 관리자 역할 리스트
================================== */
const ALLOWED_ROLES = [
    "1256830559955456010",
    "1452313877793734706"
];

/* ==================================
   이벤트 등록
================================== */
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const cmd = client.commands.get(interaction.commandName);
    if (!cmd) return;

    /* 권한 체크 */
    if (interaction.member) {
        const hasRole = interaction.member.roles.cache
            .some(r => ALLOWED_ROLES.includes(r.id));

        if (!hasRole) {
            return interaction.reply({
                content: "⚠️ 이 명령을 사용할 권한이 없습니다.",
                ephemeral: true
            });
        }
    }

    try {
        await cmd.execute(interaction, client);
    } catch (err) {
        console.error("❌ 명령 실행 오류:", err);

        try {
            if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({
                    content: "명령 실행 중 오류가 발생했습니다.",
                    ephemeral: true
                });
            } else {
                await interaction.followUp({
                    content: "명령 실행 중 오류가 발생했습니다.",
                    ephemeral: true
                });
            }
        } catch (e) {
            console.error("❌ error handler failed", e);
        }
    }
});

/* ==================================
   슬래시 명령 최신화
================================== */
async function registerCommands() {
    const rest = new REST({ version: "10" })
        .setToken(process.env.DISCORD_TOKEN);

    await rest.put(
        Routes.applicationGuildCommands(
            process.env.CLIENT_ID,
            process.env.GUILD_ID
        ),
        { body: commands }
    );

    console.log("⚙ 슬래시 커맨드 등록 완료");
}

/* ==================================
   로그인 완료 이벤트
================================== */
client.once("ready", async () => {
    console.log(`🤖 로그인 완료: ${client.user.tag}`);

    if (process.env.REGISTER_SLASH === "true") {
        console.log("⚙ 슬래시 명령 등록 시작");
        await registerCommands();
    } else {
        console.log("⏭ 슬래시 등록 패스 (REGISTER_SLASH=false)");
    }

    console.log("🚀 봇 준비 완료");
});

/* ==================================
   Discord 로그인 (중요)
================================== */
client.login(process.env.DISCORD_TOKEN)
    .then(() => console.log("✅ client.login() 성공"))
    .catch(err => {
        console.error("❌ client.login() 실패", err);
        process.exit(1);
    });

/* ==================================
   Fly.io Health Check Server
================================== */
http.createServer((req, res) => {
    res.writeHead(200);
    res.end("Bot Running");
}).listen(3000, "0.0.0.0", () => {
    console.log("🌍 HTTP health check ready (3000)");
});
