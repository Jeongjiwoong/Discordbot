import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";
import { getWarning } from "../utils/moderation.js";

export default {
    data: new SlashCommandBuilder()
        .setName("경고확인")
        .setDescription("유저의 누적 경고를 확인합니다.")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addUserOption(o =>
            o.setName("유저")
                .setDescription("확인할 유저")
                .setRequired(true)
        ),

    async execute(interaction) {
        const target = interaction.options.getUser("유저", true);
        const doc = await getWarning(interaction.guild.id, target.id);

        if (!doc) {
            return interaction.reply({
                content: `⭕ <@${target.id}> 님은 현재 경고가 없습니다.`,
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle("📋 경고 내역")
            .addFields(
                { name: "유저", value: `<@${target.id}>` },
                { name: "누적 경고", value: `${doc.count}회` },
                { name: "최근 사유", value: doc.lastReason || "없음" }
            )
            .setTimestamp(doc.updatedAt);

        return interaction.reply({ embeds: [embed], ephemeral: true });
    }
};
