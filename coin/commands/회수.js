// commands/회수.js
import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import User from "../schema/User.js";

// 관리자 역할 ID 배열
const ALLOWED_ROLES = [
    "1443991955263717488", // 예: 관리자 역할
    "1444020413599580260"  // 예: 부관리자 역할
];

// 로그 채널 ID 배열
const LOG_CHANNEL_ID = ["1447590207926046833"];

export default {
    data: new SlashCommandBuilder()
        .setName("회수")
        .setDescription("관리자 전용: 특정 유저의 돈을 회수(빼앗기)합니다.")
        .addUserOption(opt =>
            opt.setName("유저")
                .setDescription("돈을 회수할 대상 유저")
                .setRequired(true)
        )
        .addIntegerOption(opt =>
            opt.setName("금액")
                .setDescription("회수할 금액 (양수 입력)")
                .setRequired(true)
        )
        .addStringOption(opt =>
            opt.setName("사유")
                .setDescription("회수 이유")
                .setRequired(true)
        ),

    async execute(interaction) {

        const executor = interaction.member;

        // 역할 권한 확인
        const hasRole = executor.roles.cache.some(role =>
            ALLOWED_ROLES.includes(role.id)
        );

        if (!hasRole) {
            return interaction.reply({
                content: "❌ 이 명령어는 권한을 가진 사용자만 사용할 수 있습니다.",
                ephemeral: true
            });
        }

        const target = interaction.options.getUser("유저", true);
        let amount = interaction.options.getInteger("금액", true);
        const reason = interaction.options.getString("사유") || "사유 없음";

        if (amount <= 0) {
            return interaction.reply({
                content: "❌ 회수 금액은 **0원 이상**이어야 합니다.",
                ephemeral: true
            });
        }

        let user = await User.findOne({ userId: target.id });
        if (!user) {
            user = await User.create({ userId: target.id });
        }

        if (user.balance < amount) {
            return interaction.reply({
                content: `❌ <@${target.id}> 님의 잔액이 부족합니다.\n현재 잔액: **${user.balance.toLocaleString()}원**`,
                ephemeral: true
            });
        }

        // 회수 처리
        user.balance -= amount;
        await user.save();

        const userEmbed = new EmbedBuilder()
            .setColor("#E74C3C")
            .setTitle("🚫 회수 처리 완료")
            .setDescription(`**${target.username}** 님의 금액이 회수되었습니다.`)
            .addFields(
                { name: "🚫 회수 금액", value: `${amount.toLocaleString()}원`, inline: true },
                { name: "🏦 현재 잔액", value: `${user.balance.toLocaleString()}원`, inline: true },
                { name: "🧾 사유", value: reason, inline: false }
            )
            .setFooter({ text: `처리자: ${interaction.user.username}` })
            .setTimestamp();

        const logEmbed = new EmbedBuilder()
            .setColor("#FF0000")
            .setTitle("📌 회수 내역 로그")
            .addFields(
                { name: "👤 대상", value: `${target} (${target.username})`, inline: false },
                { name: "🧑‍⚖ 실행 관리자", value: `${interaction.user}`, inline: false },
                { name: "🚫 회수 금액", value: `${amount.toLocaleString()}원`, inline: true },
                { name: "🏦 회수 후 잔액", value: `${user.balance.toLocaleString()}원`, inline: true },
                { name: "🧾 사유", value: reason }
            )
            .setTimestamp();

        await interaction.reply({ embeds: [userEmbed] });

        // 로그 채널 전송
        for (const channelId of LOG_CHANNEL_ID) {
            try {
                let logChannel = interaction.guild.channels.cache.get(channelId);

                if (!logChannel) {
                    logChannel = await interaction.guild.channels.fetch(channelId).catch(() => null);
                }

                if (!logChannel) {
                    console.warn(`⚠ 로그 채널(${channelId})을 찾을 수 없습니다.`);
                    continue;
                }

                await logChannel.send({ embeds: [logEmbed] });

            } catch (err) {
                console.error(`❌ 로그 채널(${channelId}) 메시지 전송 실패:`, err);
            }
        }
    }
};
