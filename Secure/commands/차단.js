import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";

import { logBan } from "../utils/log.js";   // ⭐ logPunishment 대신 logBan 사용
import { reasonTemplate } from "../utils/reasonTemplate.js";

export default {
    data: new SlashCommandBuilder()
        .setName("차단")
        .setDescription("🚫 특정 유저를 서버에서 차단합니다.")
        .addUserOption(opt =>
            opt.setName("유저")
                .setDescription("차단할 대상 유저")
                .setRequired(true)
        )
        .addStringOption(opt =>
            opt.setName("사유")
                .setDescription("차단 사유 (선택)")
                .setRequired(false)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),

    async execute(interaction) {

        try {

            const target = interaction.options.getUser("유저");
            const reasonInput = interaction.options.getString("사유") || "사유 없음";

            const reason = reasonTemplate(reasonInput);

            const member = await interaction.guild.members.fetch(target.id)
                .catch(() => null);

            if (!member) {
                return interaction.reply({
                    content: "❗ 해당 유저를 찾을 수 없습니다.",
                    ephemeral: true
                });
            }

            if (!member.bannable) {
                return interaction.reply({
                    content: "❌ 이 유저는 차단할 수 없습니다.",
                    ephemeral: true
                });
            }

            await member.ban({ reason });

            await interaction.reply({
                content: `🚫 차단 완료\n• 대상: **${target.tag}**\n• 사유: ${reason}`,
                ephemeral: true
            });

            // ⭐ 로그 기록(log.js 내부 logBan) 호출
            await logBan(
                interaction.guild,
                target,
                reason,
                "manual"
            );

        } catch (err) {
            console.error("차단 오류:", err);

            if (!interaction.replied && !interaction.deferred) {
                return interaction.reply({
                    content: "⚠️ 차단 중 오류가 발생했습니다.",
                    ephemeral: true
                });
            }
        }

    }
};
