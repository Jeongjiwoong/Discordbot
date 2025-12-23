import {
    Client,
    GatewayIntentBits,
    Partials,
    SlashCommandBuilder,
    Routes,
    REST,
    EmbedBuilder
} from "discord.js";
import mongoose from "mongoose";
import ReactionRole from "./models/ReactionRole.js";
import "dotenv/config";
import http from "http";

/* ======================================================
   Discord Client
====================================================== */
const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMessageReactions,
        GatewayIntentBits.GuildMembers
    ],
    partials: [
        Partials.Message,
        Partials.Channel,
        Partials.Reaction,
        Partials.User,
        Partials.GuildMember
    ]
});

/* ======================================================
   MongoDB
====================================================== */
mongoose.connect(process.env.MONGO_URI)
    .then(() => console.log("📦 MongoDB Connected"));

mongoose.connection.on("connected", () => {
    console.log("🔥 Connected DB:", mongoose.connection.name);
});

/* ======================================================
   Reaction Role Cache
====================================================== */
const reactionCache = new Map();

/* ======================================================
   권한 허용 역할
====================================================== */
const ALLOWED_ROLE_IDS = [
    "1444020413599580260",
    "1443991955263717488",
    "1445343453759275091",
    "1445343508905984040"
];

/* ======================================================
   메시지 어디서든 찾기
====================================================== */
async function findMessageAnywhere(guild, msgId) {
    for (const channel of guild.channels.cache.values()) {
        if (!channel.isTextBased()) continue;
        try {
            const m = await channel.messages.fetch(msgId);
            return m;
        } catch { }
    }
    return null;
}

/* ======================================================
   Slash Commands
====================================================== */
const commands = [
    new SlashCommandBuilder()
        .setName("reaction_add")
        .setDescription("특정 메시지에 여러 반응 역할을 등록합니다.")
        .addStringOption(o =>
            o.setName("messageid").setDescription("반응 메시지 ID").setRequired(true))
        .addStringOption(o =>
            o.setName("emoji").setDescription("이모지 목록").setRequired(true))
        .addStringOption(o =>
            o.setName("roleid").setDescription("역할ID 목록").setRequired(true))
        .addChannelOption(o =>
            o.setName("channel").setDescription("메시지 채널").setRequired(true)),

    new SlashCommandBuilder()
        .setName("reaction_remove")
        .setDescription("등록된 반응 역할 삭제")
        .addStringOption(o =>
            o.setName("messageid").setDescription("메시지 ID").setRequired(true))
        .addStringOption(o =>
            o.setName("emoji").setDescription("삭제할 이모지 목록").setRequired(true))
        .addChannelOption(o =>
            o.setName("channel").setDescription("메시지 채널").setRequired(true)),

    new SlashCommandBuilder()
        .setName("reaction_clone")
        .setDescription("메시지 복사/전송")
        .addStringOption(o =>
            o.setName("messageid").setDescription("복사할 메시지 ID").setRequired(true))
        .addChannelOption(o =>
            o.setName("channel").setDescription("전송 채널").setRequired(true)),

    new SlashCommandBuilder()
        .setName("reaction_embed")
        .setDescription("임베드 생성 및 전송")
        .addStringOption(o =>
            o.setName("title").setDescription("제목").setRequired(true))
        .addStringOption(o =>
            o.setName("description").setDescription("내용").setRequired(true))
        .addStringOption(o =>
            o.setName("color").setDescription("HEX 색상 (#000000)").setRequired(false))
        .addChannelOption(o =>
            o.setName("channel").setDescription("전송 채널 (기본 = 현재)").setRequired(false))
].map(c => c.toJSON());


/* ======================================================
   Slash Deploy
====================================================== */
const rest = new REST({ version: "10" }).setToken(process.env.BOT_TOKEN);

async function deploy() {
    await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: commands }
    );
    console.log("⚡ Slash Commands Deployed");
}


/* ======================================================
   Interaction Handler
====================================================== */
client.on("interactionCreate", async interaction => {

    if (!interaction.isChatInputCommand()) return;

    const member = interaction.member;

    if (!member.roles.cache.some(r => ALLOWED_ROLE_IDS.includes(r.id))) {
        return interaction.reply({
            content: "❌ 권한 부족",
            flags: 64
        });
    }

    await interaction.deferReply({ flags: 64 });

    try {

        /* ============ /reaction_embed ============== */
        if (interaction.commandName === "reaction_embed") {

            const title = interaction.options.getString("title");
            const desc = interaction.options.getString("description");
            const color = interaction.options.getString("color") ?? "#2b2d31";
            const channel = interaction.options.getChannel("channel") ?? interaction.channel;

            const embed = new EmbedBuilder()
                .setTitle(title)
                .setDescription(desc)
                .setColor(color);

            const sent = await channel.send({ embeds: [embed] });
            return interaction.editReply(`✔ 전송됨: ${sent.id}`);
        }


        /* ============ /reaction_clone ============== */
        if (interaction.commandName === "reaction_clone") {

            const msgId = interaction.options.getString("messageid");
            const target = interaction.options.getChannel("channel");

            const msg = await findMessageAnywhere(interaction.guild, msgId);
            if (!msg) return interaction.editReply("❌ 메시지를 찾을 수 없음");

            let newMsg;

            if (msg.embeds.length > 0) {
                newMsg = await target.send({ embeds: msg.embeds });
            } else {
                newMsg = await target.send(msg.content);
            }

            return interaction.editReply(`✔ 복제됨: ${newMsg.id}`);
        }


        /* ============ /reaction_add ============== */
        if (interaction.commandName === "reaction_add") {

            const msgId = interaction.options.getString("messageid");
            const emojiInputs = interaction.options.getString("emoji");
            const roleInputs = interaction.options.getString("roleid");
            const channel = interaction.options.getChannel("channel");

            const msg = await channel.messages.fetch(msgId).catch(() => null)
                ?? await findMessageAnywhere(interaction.guild, msgId);

            if (!msg) return interaction.editReply("❌ 메시지를 찾을 수 없음");

            const emojiList = emojiInputs.split(",").map(s => s.trim());
            const roleList = roleInputs.split(",").map(s => s.trim());

            if (emojiList.length !== roleList.length)
                return interaction.editReply("❌ 이모지 ≠ 역할");

            let added = 0;

            for (let i = 0; i < emojiList.length; i++) {

                const e = emojiList[i];
                const roleId = roleList[i];

                const match = e.match(/<a?:([^:]+):(\d+)>/);
                const emojiToReact = match ? match[2] : e;

                let type, emojiName, emojiId;

                if (match) {
                    type = "custom";
                    emojiName = match[1];
                    emojiId = match[2];
                } else {
                    type = "unicode";
                    emojiName = e;
                }

                await msg.react(emojiToReact).catch(() => null);

                const doc = await ReactionRole.create({
                    msgId,
                    type,
                    emojiName,
                    emojiId,
                    roleId
                });

                const arr = reactionCache.get(msgId) ?? [];
                arr.push(doc);
                reactionCache.set(msgId, arr);

                added++;
            }

            return interaction.editReply(`✔ ${added}개 등록됨`);
        }



        /* ============ /reaction_remove ============== */
        if (interaction.commandName === "reaction_remove") {

            const msgId = interaction.options.getString("messageid");
            const emojiInputs = interaction.options.getString("emoji");
            const channel = interaction.options.getChannel("channel");

            const msg = await channel.messages.fetch(msgId).catch(() => null)
                ?? await findMessageAnywhere(interaction.guild, msgId);

            if (!msg) return interaction.editReply("❌ 메시지를 찾을 수 없음");

            const emojiList = emojiInputs.split(",").map(e => e.trim());

            let removed = 0;

            for (const e of emojiList) {

                const match = e.match(/<a?:([^:]+):(\d+)>/);
                const query = { msgId };

                if (match) {
                    query.type = "custom";
                    query.emojiId = match[2];
                } else {
                    query.type = "unicode";
                    query.emojiName = e;
                }

                const doc = await ReactionRole.findOne(query);
                if (!doc) continue;

                await ReactionRole.deleteOne({ _id: doc._id });

                const arr = reactionCache.get(msgId)
                    ?.filter(r => !(r.emojiName === doc.emojiName && r.emojiId === doc.emojiId));

                reactionCache.set(msgId, arr);
                removed++;
            }

            return interaction.editReply(`🗑 ${removed}개 삭제됨`);
        }

    } catch (err) {
        console.error(err);
        interaction.editReply("⚠ 오류 발생");
    }
});


/* ======================================================
   Reaction Events
====================================================== */
client.on("messageReactionAdd", async (reaction, user) => {

    try {
        if (reaction.partial) await reaction.fetch();
        if (user.partial) await user.fetch();
        if (user.bot) return;

        const msgId = reaction.message.id;

        const docs = reactionCache.get(msgId);
        if (!docs) return;

        const doc = docs.find(d =>
            d.type === "custom"
                ? d.emojiId === reaction.emoji.id
                : d.emojiName === reaction.emoji.name
        );

        if (!doc) return;

        const member = await reaction.message.guild.members.fetch(user.id);
        await member.roles.add(doc.roleId);

    } catch (e) { console.error(e); }
});


client.on("messageReactionRemove", async (reaction, user) => {

    try {
        if (reaction.partial) await reaction.fetch();
        if (user.partial) await user.fetch();
        if (user.bot) return;

        const msgId = reaction.message.id;

        const docs = reactionCache.get(msgId);
        if (!docs) return;

        const doc = docs.find(d =>
            d.type === "custom"
                ? d.emojiId === reaction.emoji.id
                : d.emojiName === reaction.emoji.name
        );

        if (!doc) return;

        const member = await reaction.message.guild.members.fetch(user.id);
        await member.roles.remove(doc.roleId);

    } catch (e) { console.error(e); }
});


/* ======================================================
   READY
====================================================== */
client.once("clientReady", async () => {
    console.log(`🤖 Logged in as ${client.user.tag}`);

    const docs = await ReactionRole.find();

    for (const doc of docs) {
        const arr = reactionCache.get(doc.msgId) ?? [];
        arr.push(doc);
        reactionCache.set(doc.msgId, arr);
    }

    console.log(`⚡ cache loaded: ${reactionCache.size}`);
});

/* ======================================================
   Fly.io Keep-Alive
====================================================== */
http.createServer((req, res) => {
    res.writeHead(200);
    res.end("bot alive");
}).listen(process.env.PORT || 3000);


/* ======================================================
   Start (Slash Deploy + Login)
====================================================== */
(async () => {
    await deploy();
    await client.login(process.env.BOT_TOKEN);
})();
