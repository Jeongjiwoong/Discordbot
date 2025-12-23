import {
    SlashCommandBuilder,
    EmbedBuilder
} from "discord.js";

import ShopItem from "../models/ShopItem.js";

/* =========================
   🎁 기프티콘 등록 허용 역할 ID
========================= */
const ALLOWED_ROLE_IDS = [
    "1444020413599580260", // 기프티콘 관리자
    "1443991955263717488"  // 디코마켓 점주
];

export default {
    data: new SlashCommandBuilder()
        .setName("기프티콘등록")
        .setDescription("🎁 기프티콘 상품/코드 등록 (지정 역할 전용)")

        /* ✅ 필수 옵션 먼저 */
        .addStringOption(o =>
            o.setName("상품명")
                .setDescription("기프티콘 상품명")
                .setRequired(true)
        )
        .addIntegerOption(o =>
            o.setName("가격")
                .setDescription("상품 가격")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("코드")
                .setDescription("줄바꿈으로 여러 개 입력")
                .setRequired(true)
        )

        /* ✅ 선택 옵션은 뒤에 */
        .addStringOption(o =>
            o.setName("이모지")
                .setDescription("상품 이모지 (선택)")
        )
        .addStringOption(o =>
            o.setName("설명")
                .setDescription("상품 설명 (선택)")
        ),

    async execute(interaction) {

        /* 🔐 역할 체크 */
        const memberRoles = interaction.member.roles.cache;
        const hasPermission = ALLOWED_ROLE_IDS.some(roleId =>
            memberRoles.has(roleId)
        );

        if (!hasPermission) {
            return interaction.reply({
                content: "❌ 이 명령어는 **기프티콘 관리자 / 점주 역할**만 사용할 수 있습니다.",
                ephemeral: true
            });
        }

        const name = interaction.options.getString("상품명");
        const price = interaction.options.getInteger("가격");
        const codes = interaction.options.getString("코드")
            .split("\n")
            .map(c => c.trim())
            .filter(Boolean);

        const emoji = interaction.options.getString("이모지") || "🎁";
        const description = interaction.options.getString("설명") || "";

        if (codes.length === 0) {
            return interaction.reply({
                content: "❌ 등록할 기프티콘 코드가 없습니다.",
                ephemeral: true
            });
        }

        let item = await ShopItem.findOne({ name, type: "GIFTICON" });

        if (item) {
            item.codes.push(...codes);
            await item.save();
        } else {
            item = await ShopItem.create({
                name,
                price,
                emoji,
                description,
                type: "GIFTICON",
                codes
            });
        }

        return interaction.reply({
            embeds: [
                new EmbedBuilder()
                    .setTitle("✅ 기프티콘 등록 완료")
                    .setColor("#2ecc71")
                    .setDescription(
                        `상품명: **${item.name}**\n` +
                        `추가 코드 수: **${codes.length}개**\n` +
                        `현재 총 재고: **${item.codes.length}개**`
                    )
            ],
            ephemeral: true
        });
    }
};
 =