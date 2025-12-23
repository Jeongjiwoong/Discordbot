import {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    PermissionFlagsBits,
    ChannelType
} from "discord.js";

/* =========================
   🏪 상점 설치 허용 역할 ID
   (여기에 추가/삭제)
========================= */
const ALLOWED_ROLE_IDS = [
    "1444020413599580260", // 기프티콘 관리자
    "1443991955263717488"  // 🛠 상점 관리자
];

export default {
    data: new SlashCommandBuilder()
        .setName("상점설치")
        .setDescription("🏪 디코마켓 상점을 지정한 채널에 설치합니다 (지정 역할 전용)")
        .setDefaultMemberPermissions(PermissionFlagsBits.SendMessages)
        .addChannelOption(opt =>
            opt.setName("채널")
                .setDescription("상점을 설치할 채널")
                .setRequired(true)
                .addChannelTypes(ChannelType.GuildText)
        ),

    async execute(interaction) {

        /* =========================
           🔐 역할 체크
        ========================= */
        const memberRoles = interaction.member.roles.cache;
        const hasPermission = ALLOWED_ROLE_IDS.some(roleId =>
            memberRoles.has(roleId)
        );

        if (!hasPermission) {
            return interaction.reply({
                content: "❌ 이 명령어는 **상점 관리자 역할**만 사용할 수 있습니다.",
                ephemeral: true
            });
        }

        /* =========================
           👻 명령어 응답 숨김
        ========================= */
        await interaction.deferReply({ ephemeral: true });

        /* =========================
           📍 채널 가져오기
        ========================= */
        const channel = interaction.options.getChannel("채널");

        if (!channel || !channel.isTextBased()) {
            return interaction.editReply({
                content: "❌ 올바른 텍스트 채널을 선택해주세요."
            });
        }

        /* =========================
           🏪 상점 임베드
        ========================= */
        const embed = new EmbedBuilder()
            .setTitle("🏪 디코마켓 상점")
            .setDescription(
                "아래 버튼을 눌러 상품을 확인하고 구매하세요.\n\n" +
                "🛒 상품 목록 보기"
            )
            .setColor("#2ecc71");

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId("SHOP_VIEW_ITEMS")
                .setLabel("🛒 상품 목록 보기")
                .setStyle(ButtonStyle.Primary)
        );

        /* =========================
           📤 지정 채널로 전송
        ========================= */
        await channel.send({
            embeds: [embed],
            components: [row]
        });

        /* =========================
           ✅ 안내 (선택)
        ========================= */
        await interaction.editReply({
            content: `✅ 상점이 ${channel} 채널에 설치되었습니다.`
        });

        // 🔥 완전 무흔적을 원하면 아래 줄 사용
        // await interaction.deleteReply();
    }
};
