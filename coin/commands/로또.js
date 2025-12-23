// commands/로또.js
import { SlashCommandBuilder, EmbedBuilder } from "discord.js";
import User from "../schema/User.js";

function wait(ms) {
    return new Promise(res => setTimeout(res, ms));
}

export default {
    data: new SlashCommandBuilder()
        .setName("로또")
        .setDescription("🎰 로또 추첨 시스템")
        .addStringOption(opt =>
            opt.setName("종류")
                .setDescription("로또 종류를 선택하세요")
                .setRequired(true)
                .addChoices(
                    { name: "💵 1000원 로또 (1~30)", value: "1000" },
                    { name: "💎 3000원 로또 (1~50)", value: "3000" },
                )
        )
        .addIntegerOption(opt =>
            opt.setName("번호1")
                .setDescription("1번째 숫자 (1~30 또는 1~50)")
                .setRequired(true)
        )
        .addIntegerOption(opt =>
            opt.setName("번호2")
                .setDescription("2번째 숫자 (1~30 또는 1~50)")
                .setRequired(true)
        )
        .addIntegerOption(opt =>
            opt.setName("번호3")
                .setDescription("3번째 숫자 (1~30 또는 1~50)")
                .setRequired(true)
        )
        .addIntegerOption(opt =>
            opt.setName("번호4")
                .setDescription("4번째 숫자 (1~30 또는 1~50)")
                .setRequired(true)
        ),

    async execute(interaction) {
        const type = interaction.options.getString("종류");
        const userId = interaction.user.id;
        let user = await User.findOne({ userId }) || await User.create({ userId });

        // 🚫 신용점수 제한 활성화
        if (user.credit?.score !== undefined && user.credit.score <= 400) {
            return interaction.reply("🚫 **신용점수 400 이하** → 로또 참여 불가 ❗\n📈 신용도를 올리면 다시 이용할 수 있어요.");
        }

        const numbers = [
            interaction.options.getInteger("번호1"),
            interaction.options.getInteger("번호2"),
            interaction.options.getInteger("번호3"),
            interaction.options.getInteger("번호4")
        ];

        if (new Set(numbers).size !== 4) {
            return interaction.reply("⚠️ 번호는 **중복 입력이 불가능합니다!**");
        }

        // 🎯 구매 금액 & 번호 범위 설정
        const price = type === "1000" ? 1000 : 3000;
        const maxNumber = type === "1000" ? 30 : 50; // ⬅️ 수정 완료

        // 🎯 입력 번호 유효성 체크
        for (const num of numbers) {
            if (num < 1 || num > maxNumber) {
                return interaction.reply(`⚠️ 숫자 **${num}**는 범위를 벗어났습니다.\n📌 \`${type === "1000" ? "1~30" : "1~50"} 범위 내로 입력하세요.\``);
            }
        }

        if (user.balance < price) {
            return interaction.reply("❌ 잔액이 부족합니다.");
        }

        user.balance -= price;
        await user.save();

        await interaction.reply("🎰 **로또 추첨을 시작합니다...**");

        // 🎯 당첨 번호 생성
        const winningNumbers = [];
        while (winningNumbers.length < 4) {
            const n = Math.floor(Math.random() * maxNumber) + 1;
            if (!winningNumbers.includes(n)) winningNumbers.push(n);
        }

        // 🎞 추첨 애니메이션
        const animationFrames = ["⏳", "🔊 딩", "🔊 딩딩", "🔊 딩↗!!"];
        for (let i = 0; i < winningNumbers.length; i++) {
            for (const frame of animationFrames) {
                await wait(350);
                await interaction.editReply(`🎰 추첨 중...\n\n${frame} → **${i + 1}번째 번호 공개중...**`);
            }

            await wait(600);
            await interaction.editReply(`🎰 추첨 중...\n\n✨ **${i + 1}번째 번호:** \`${winningNumbers[i]}\``);
            await wait(800);
        }

        // 🎯 결과 계산
        const matches = numbers.filter(n => winningNumbers.includes(n)).length;

        let reward = 0;
        if (type === "1000") {
            if (matches === 1) reward = 2000;
            else if (matches === 2) reward = 4000;
            else if (matches === 3) reward = 6000;
            else if (matches === 4) reward = 10000;
        } else {
            if (matches === 1) reward = 7000;
            else if (matches === 2) reward = 10000;
            else if (matches === 3) reward = 15000;
            else if (matches === 4) reward = 20000;
        }

        user.balance += reward;
        await user.save();

        const gif = reward > 0
            ? "https://media.tenor.com/5cBxE-1UlYMAAAAC/yay-celebrate.gif"
            : "https://media.tenor.com/6yBe1yAi8dwAAA-C/sad-cat.gif";

        const resultEmbed = new EmbedBuilder()
            .setColor(reward > 0 ? "#f1c40f" : "#34495e")
            .setTitle(reward > 0 ? "🎉 당첨!!" : "💀 꽝!")
            .setDescription(
                reward > 0
                    ? `💎 축하합니다! \`${reward.toLocaleString()}원\` 당첨!!`
                    : `😿 다음엔 행운이 올 거예요...`
            )
            .addFields(
                { name: "🎟 선택 번호", value: numbers.join(", "), inline: true },
                { name: "✨ 당첨 번호", value: winningNumbers.join(", "), inline: true },
                { name: "🎯 맞춘 개수", value: `\`${matches}개\`` },
                { name: "💰 현재 잔액", value: `${user.balance.toLocaleString()}원` }
            )
            .setImage(gif)
            .setFooter({ text: "행운은 준비된 자에게 🍀" })
            .setTimestamp();

        await wait(1000);
        await interaction.editReply({ content: "", embeds: [resultEmbed] });
    }
};
