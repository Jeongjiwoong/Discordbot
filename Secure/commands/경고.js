import {
    SlashCommandBuilder,
    PermissionFlagsBits,
    EmbedBuilder
} from "discord.js";

import { addWarning } from "../utils/moderation.js";
import { logWarning } from "../utils/log.js";

export default {
    data: new SlashCommandBuilder()
        .setName("경고추가")
        .setDescription("지정 유저에게 경고를 부여합니다.")
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .addUserOption(o =>
            o.setName("유저")
                .setDescription("경고 대상")
                .setRequired(true)
        )
        .addStringOption(o =>
            o.setName("사유")
                .setDescription("경고 사유")
                .setRequired(false)
        ),

    async execute(interaction) {
        const target = interaction.options.getUser("유저", true);
        const reason = interaction.options.getString("사유") ?? "사유 없음";

        const doc = await addWarning(
            interaction.guild.id,
            target.id,
            reason,
            interaction.guild
        );

        await logWarning(
            interaction.guild,
            target,
            doc.count,
            reason
        );

        const embed = new EmbedBuilder()
            .setTitle("⚠ 경고 부여됨")
            .setDescription(`<@${target.id}> 님에게 경고가 부여되었습니다.`)
            .addFields(
                { name: "사유", value: reason },
                { name: "누적 경고", value: `${doc.count}회` }
            )
            .setTimestamp();

        if (doc.count >= 5) {
            embed.addFields({
                name: "🚫 상태",
                value: "❗ 누적 경고 **5회 초과로 자동 차단되었습니다.**"
            });
        }

        return interaction.reply({ embeds: [embed] });
    }
};
