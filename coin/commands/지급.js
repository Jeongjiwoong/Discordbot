// commands/지급.js
import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import User from "../schema/User.js";

const ALLOWED_ROLE_ID = ["1443991955263717488", "1444020413599580260"];

export default {
    data: new SlashCommandBuilder()
        .setName("지급")
        .setDescription("관리 권한 역할을 가진 사람만 돈을 지급할 수 있습니다.")
        .addUserOption(opt =>
            opt.setName("유저")
                .setDescription("지급 대상")
                .setRequired(true)
        )
        .addIntegerOption(opt =>
            opt.setName("금액")
                .setDescription("지급 금액")
                .setRequired(true)
        ),

    async execute(interaction) {

        if (!interaction.member.roles.cache.some(role => ALLOWED_ROLE_ID.includes(role.id))) {
            return interaction.reply({
                content: "⛔ **권한 부족 — 이 명령어는 지정된 역할이 있어야 사용 가능합니다.**",
                ephemeral: true
            });
        }

        const target = interaction.options.getUser("유저");
        const amount = interaction.options.getInteger("금액");

        if (amount <= 0) {
            return interaction.reply("⚠️ 지급 금액은 **0보다 커야 합니다.**");
        }

        let user = await User.findOne({ userId: target.id });
        if (!user) user = await User.create({ userId: target.id });

        user.balance += amount;
        await user.save();

        const embed = new EmbedBuilder()
            .setColor("#00B894")
            .setTitle("💸 지급 완료")
            .addFields(
                { name: "📌 지급 대상", value: `${target.username}`, inline: true },
                { name: "💰 지급 금액", value: `${amount.toLocaleString()}원`, inline: true },
                { name: "🏦 현재 잔액", value: `${user.balance.toLocaleString()}원`, inline: false }
            )
            .setFooter({ text: `명령 실행자: ${interaction.user.username}` })
            .setTimestamp();

        await interaction.reply({ embeds: [embed] });
    }
};
