// commands/차단해제.js
import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";

import { logUnban } from "../utils/log.js";
import Warning from "../models/Warning.js";   // 🔥 경고 값 직접 세팅 위해 추가

export default {
    data: new SlashCommandBuilder()
        .setName("차단해제")
        .setDescription("유저의 서버 차단을 해제합니다.")
        .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
        .addStringOption(o =>
            o.setName("유저id")
                .setDescription("차단 해제할 유저 ID")
                .setRequired(true)
        ),

    async execute(interaction) {
        const userId = interaction.options.getString("유저id");
        const guildId = interaction.guild.id;

        try {
            // 밴 해제
            await interaction.guild.bans.remove(userId);

            // ===========================
            // 📌 경고 횟수 2회로 설정
            // ===========================
            await Warning.findOneAndUpdate(
                { guildId, userId },
                {
                    $set: {
                        count: 2,
                        lastReason: "차단 해제 처리로 경고 2회 설정",
                        updatedAt: new Date()
                    }
                },
                { upsert: true }
            );

            await logUnban(interaction.guild, userId);

            const embed = new EmbedBuilder()
                .setTitle("☑ 차단 해제 완료")
                .setDescription(
                    `ID: ${userId}\n⚠ 경고가 **2회로 설정**되었습니다.`
                );

            return interaction.reply({ embeds: [embed] });

        } catch (err) {
            return interaction.reply({
                content: "차단 해제 실패. 이미 해제된 유저일 수 있습니다.",
                ephemeral: true
            });
        }
    }
};
