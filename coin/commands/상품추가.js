// commands/상품추가.js

import {
    SlashCommandBuilder,
    EmbedBuilder
} from "discord.js";

import StockItem from "../models/StockItem.js";

// 관리자 ID 목록
const ALLOWED_ROLES = [
    "1444020413599580260",
    "1443991955263717488"
];
const ALLOWED_ADMINS = ["806669250558558208", "1317188339446710357"];

// 🔍 커스텀 이모지 감지
function extractEmoji(raw) {
    // 유니코드 이모지일 경우 그대로 사용
    if (!raw.includes(":")) return raw;

    // 커스텀 이모지 예: <:name:id> 또는 <a:name:id>
    const match = raw.match(/<(a)?:\w+:(\d+)>/);
    return match ? raw : null;
}

export default {
    data: new SlashCommandBuilder()
        .setName("상품추가")
        .setDescription("📦 재고 DB에 상품을 등록합니다.")
        .addStringOption(o =>
            o.setName("이름")
                .setDescription("상품 이름을 입력")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("이모지")
                .setDescription("유니코드 또는 커스텀 이모지 가능")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("카테고리")
                .setDescription("상품 분류")
                .setRequired(false)
        )
        .addIntegerOption(o =>
            o.setName("보관일수")
                .setDescription("기본 보관 가능 기간 (일)")
                .setRequired(false)
        ),

    async execute(interaction) {

        const userId = interaction.user.id;

        // 관리자 체크
        if (
            !interaction.member.roles.cache.has(ALLOWED_ROLES) &&
            !ALLOWED_ADMINS.includes(interaction.user.id)
        ) {
            return interaction.reply({
                content: "🚫 이 명령은 관리자 권한이 필요합니다.",
                ephemeral: true
            });
        }

        const name = interaction.options.getString("이름");
        const emojiRaw = interaction.options.getString("이모지");

        // 커스텀/유니코드 이모지 체크
        const emoji = extractEmoji(emojiRaw);
        if (!emoji) {
            return interaction.reply({
                content: "❌ 잘못된 이모지 형식입니다. `<:name:id>` 형태 또는 유니코드 사용",
                ephemeral: true
            });
        }

        const category = interaction.options.getString("카테고리") || "기타";
        const shelfLife = interaction.options.getInteger("보관일수") || 3;

        try {
            const item = await StockItem.create({
                name,
                emoji,
                category,
                baseShelfLife: shelfLife
            });

            const embed = new EmbedBuilder()
                .setTitle("📦 상품이 추가되었습니다.")
                .setDescription(`${emoji} **${name}**`)
                .addFields(
                    { name: "카테고리", value: category, inline: true },
                    { name: "보관일", value: `${shelfLife}일`, inline: true }
                )
                .setColor("#2ecc71");

            return interaction.reply({ embeds: [embed] });

        } catch (err) {
            console.error(err);

            return interaction.reply({
                content: "❌ DB 저장 중 오류 발생",
                ephemeral: true
            });
        }
    }
};
