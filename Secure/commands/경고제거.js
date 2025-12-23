import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";

import { removeWarning } from "../utils/moderation.js";
import { logWarningRemove } from "../utils/log.js";

export default {
    data: new SlashCommandBuilder()
        .setName("경고삭제")
        .setDescription("유저의 경고를 1회 제거합니다.")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addUserOption(o =>
            o.setName("유저")
                .setDescription("대상 유저")
                .setRequired(true)
        ),

    async execute(interaction) {
        const target = interaction.options.getUser("유저", true);
        const doc = await removeWarning(interaction.guild.id, target.id);

        if (!doc) {
            return interaction.reply({
                content: `⭕ <@${target.id}> 님은 경고가 없습니다.`,
                ephemeral: true
            });
        }

        await logWarningRemove(
            interaction.guild,
            target,
            doc.count
        );

        const embed = new EmbedBuilder()
            .setTitle("🗑 경고 삭제됨")
            .addFields(
                { name: "대상", value: `<@${target.id}>` },
                { name: "남은 경고", value: `${doc.count}회` }
            )
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }
};
