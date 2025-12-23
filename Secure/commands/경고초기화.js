import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";

import { resetWarning } from "../utils/moderation.js";
import { logWarningReset } from "../utils/log.js";

export default {
    data: new SlashCommandBuilder()
        .setName("경고초기화")
        .setDescription("유저의 경고를 모두 초기화합니다.")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addUserOption(o =>
            o.setName("유저")
                .setDescription("대상 유저")
                .setRequired(true)
        ),

    async execute(interaction) {
        const target = interaction.options.getUser("유저", true);
        const doc = await resetWarning(interaction.guild.id, target.id);

        if (!doc) {
            return interaction.reply({
                content: `⭕ <@${target.id}> 님은 현재 경고가 없습니다.`,
                ephemeral: true
            });
        }

        await logWarningReset(
            interaction.guild,
            target
        );

        const embed = new EmbedBuilder()
            .setTitle("🧹 경고 초기화 완료")
            .setDescription(`<@${target.id}> 님의 전체 경고가 초기화되었습니다.`)
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }
};
