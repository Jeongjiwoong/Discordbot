import "dotenv/config";
import { REST, Routes } from "discord.js";
import { readdirSync } from "fs";
import path from "path";

/* =========================
   환경 변수 체크
========================= */
if (!process.env.TOKEN) {
    throw new Error("❌ TOKEN 이 .env 에 없습니다.");
}
if (!process.env.CLIENT_ID) {
    throw new Error("❌ CLIENT_ID 가 .env 에 없습니다.");
}
if (!process.env.GUILD_ID) {
    throw new Error("❌ GUILD_ID 가 .env 에 없습니다.");
}

console.log("CLIENT_ID =", process.env.CLIENT_ID);
console.log("GUILD_ID  =", process.env.GUILD_ID);

/* =========================
   명령어 로딩
========================= */
const commands = [];
const commandsPath = path.resolve("./commands");
const commandFiles = readdirSync(commandsPath).filter(file =>
    file.endsWith(".js")
);

for (const file of commandFiles) {
    const command = await import(`./commands/${file}`);

    // ✅ SlashCommandBuilder(data) 기반
    if (command.default?.data) {
        commands.push(command.default.data.toJSON());
        console.log(`✔ data 기반 등록 → ${command.default.data.name}`);
        continue;
    }

    console.log(`⚠️ 명령어 구조 오류 → ${file}`);
}

/* =========================
   Discord REST
========================= */
const rest = new REST({ version: "10" }).setToken(process.env.TOKEN);

/* =========================
   길드 커맨드 등록 (즉시 반영)
========================= */
try {
    console.log("📌 Discord 길드 커맨드 등록 중...");

    await rest.put(
        Routes.applicationGuildCommands(
            process.env.CLIENT_ID,
            process.env.GUILD_ID
        ),
        { body: commands }
    );

    console.log("🎉 길드 슬래시 커맨드 등록 완료!");
} catch (error) {
    console.error("❌ 등록 실패");
    console.error(error);
}
