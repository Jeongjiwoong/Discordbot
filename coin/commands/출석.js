// commands/출석.js
import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import User from "../schema/User.js";

export default {
    data: new SlashCommandBuilder()
        .setName("출석")
        .setDescription("📅 오늘의 출석 보상을 받습니다."),

    async execute(interaction) {
        const userId = interaction.user.id;

        const now = new Date();
        const today = now.toISOString().slice(0, 10);

        // 유저 로드/생성
        let user = await User.findOne({ userId });
        if (!user) {
            user = await User.create({
                userId,
                balance: 5000,
                daily: {
                    count: 0,
                    lastClaim: null,
                    month: now.getMonth() + 1,
                    monthRewardGiven: false
                }
            });
        }

        // 날짜 비교
        const lastClaim = user.daily.lastClaim
            ? user.daily.lastClaim.toISOString().slice(0, 10)
            : null;

        if (lastClaim === today) {
            return interaction.reply({
                content: "⚠ 이미 오늘 출석을 완료했어요!",
                ephemeral: true
            });
        }

        // 월 갱신 체크
        const nowMonth = now.getMonth() + 1;

        if (!user.daily.month || user.daily.month !== nowMonth) {
            user.daily.month = nowMonth;
            user.daily.count = 0;
            user.daily.monthRewardGiven = false;
        }

        // 기본 지급
        user.balance += 100;
        user.daily.count++;
        user.daily.lastClaim = now;

        let bonusMsg = "";

        // 개근 보상
        if (user.daily.count === 30 && !user.daily.monthRewardGiven) {
            user.balance += 5000;
            user.daily.monthRewardGiven = true;
            bonusMsg = "\n🎉 **30일 개근 보상 +5,000원 지급!**";
        }

        await user.save();

        const embed = new EmbedBuilder()
            .setTitle("📅 출석 완료!")
            .setDescription(`💸 +100원 지급 완료${bonusMsg}`)
            .addFields(
                { name: "이번 달 출석", value: `${user.daily.count} 일`, inline: true },
                { name: "현재 잔액", value: `${user.balance.toLocaleString()} 원`, inline: true }
            )
            .setColor("#4CAF50")
            .setTimestamp();

        return interaction.reply({ embeds: [embed] });
    }
};
