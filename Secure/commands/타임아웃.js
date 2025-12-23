// commands/타임아웃.js
import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";

import { logTimeout } from "../utils/log.js";   // 추가

export default {
    data: new SlashCommandBuilder()
        .setName("타임아웃")
        .setDescription("유저에게 타임아웃을 적용합니다.")
        .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
        .addUserOption(o =>
            o.setName("유저")
                .setDescription("대상 유저")
                .setRequired(true)
        )
        .addIntegerOption(o =>
            o.setName("분")
                .setDescription("타임아웃 시간(분 단위)")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("사유")
                .setDescription("사유")
                .setRequired(false)
        ),

    async execute(interaction) {
        const target = interaction.options.getUser("유저", true);
        const minutes = interaction.options.getInteger("분");
        const reason = interaction.options.getString("사유") ?? "사유 없음";

        const ms = minutes * 60 * 1000;
        const member = await interaction.guild.members.fetch(target.id).catch(() => null);

        if (!member || !member.moderatable) {
            return interaction.reply({
                content: "봇이 이 유저를 타임아웃할 권한이 없습니다.",
                ephemeral: true
            });
        }

        await member.timeout(ms, reason);

        await logTimeout(interaction.guild, target, minutes, reason); // 로그 추가

        const embed = new EmbedBuilder()
            .setTitle("⏳ 타임아웃 적용")
            .addFields(
                { name: "대상", value: `<@${target.id}>` },
                { name: "기간", value: `${minutes}분` },
                { name: "사유", value: reason }
            )
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};
