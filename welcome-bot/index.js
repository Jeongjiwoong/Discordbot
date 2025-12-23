import {
    Client,
    GatewayIntentBits,
    EmbedBuilder,
    PermissionsBitField
} from "discord.js";
import "dotenv/config";

const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent
    ]
});

const prefix = ".";

// 여러 채널
const allowedChannelIds = [
    "1444000007052197979",
    "1444016901444341780"
];

// 여러 역할
const allowedRoleIds = [
    "1449044821296807988",
    "1444020413599580260",
    "1443991955263717488",
    "1445343453759275091",
    "1445343508905984040"
];

const welcomeImage = "https://cdn.discordapp.com/attachments/1307733306963394640/1451377426109300796/c826fd4e5a2f146b.gif?ex=6945f40f&is=6944a28f&hm=fa2541d26a32f652897c1bfa527ec7c9ab4ef8186e10b4fd15be1fca6bef42c9&";


client.on("messageCreate", async (message) => {

    if (message.author.bot || !message.guild) return;
    if (!message.content.startsWith(prefix)) return;

    const args = message.content.slice(prefix.length).trim().split(/ +/);
    const command = args.shift()?.toLowerCase();

    if (command === "환영") {

        if (!allowedChannelIds.includes(message.channel.id)) {
            return message.reply("이 명령어는 지정된 채널에서만 가능합니다 🔐");
        }

        const member = message.member;

        const isAdmin = member.permissions.has(
            PermissionsBitField.Flags.Administrator
        );

        const hasAllowedRole = allowedRoleIds.some(roleId =>
            member.roles.cache.has(roleId)
        );

        if (!isAdmin && !hasAllowedRole) {
            return message.reply("권한이 없습니다 ❗");
        }

        const target = message.mentions.members.first();
        if (!target) {
            return message.reply("환영할 유저를 멘션해주세요. 예: `.환영 @유저`");
        }

        const avatar = target.displayAvatarURL({ dynamic: true, size: 256 });
        const serverIcon = message.guild.iconURL({ dynamic: true, size: 256 });

        const embed = new EmbedBuilder()
            .setColor("Random")
            .setTitle(`${target.displayName}`)   // 핵심 수정부분
            .setThumbnail(avatar)
            .setDescription(
                `디코마켓에 오신 손님분들을 환영합니다 !
ᅠ
<a:chx_emoji_26:1448960908549165229> 디스코드 속 24시간 편의점 컨셉의 디코마켓 .ᐟ

<a:chx_emoji_24:1448960819969658900> 전용봇으로 재화를 얻을 수 있어요 .ᐟ
ㄴ 알바 및 출석,이벤트등 콘텐츠도 준비되어있어요 

<a:chx_emoji_25:1448960857873584149> 적응이 어려운 경우 <@&1450559827662209256>을 멘션해주세요
ㄴ 언제나 여러분들의 적응을 도와드리겠습니다

<a:chx_emoji_29:1448963069622485004> 서버활동을 하면서 문제가 생겼다면 https://discord.com/channels/1443680038535954644/1443999428192108716에서 신고해주세요
ㄴ 저희는 클린하고 문제없는 편의점을 운영합니다

이상 디코마켓에서 즐거운 쇼핑 되시길 바랍니다.ᐟ
<:A_chx_emoji10:1450840353648152667> <:A_chx_emoji11:1450840389995987014> <:A_chx_emoji12:1450840416495599676> <:A_chx_emoji13:1450840440445337683>: 
`
            )
            .setTimestamp();

        const footerOptions = { text: "디코마켓 [가오픈]" };
        if (serverIcon) footerOptions.iconURL = serverIcon;

        embed.setFooter(footerOptions);

        if (welcomeImage) embed.setImage(welcomeImage);

        await message.channel.send({ embeds: [embed] });
    }
});

client.on("ready", () => {
    console.log(`🤖 로그인 완료: ${client.user.tag}`);
});

client.login(process.env.BOT_TOKEN);
