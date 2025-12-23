// commands/알바.js
import {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder
} from "discord.js";

export default {
    data: new SlashCommandBuilder()
        .setName("알바")
        .setDescription("🛒 디코마켓 알바 시스템"),

    async execute(interaction) {

        const embed = new EmbedBuilder()
            .setTitle("🛒 디코마켓 알바 출근 완료")
            .setDescription(`자… 또 오셨네요? 😮‍💨  
돈 벌러 온 거 맞죠?

👇 오늘 할 일 골라보세요.  

> 👥 **손님 응대하기**  
↳ 운 좋으면 천사 손님, 운 나쁘면 멘탈 터짐  

> 📦 **재고 정리하기**  
↳ 조용해보이지만 무릎 삭제됨  

> 🧽 **기타 잡일**  
↳ 뭐하게 될지 나도 모름  

💡 *주의:*  
스트레스 받아도 사장님은 모릅니다.  
돈은 알바생의 정신력을 먹고 자랍니다. 💸`)
            .setColor("#FFDE59");

        const select = new StringSelectMenuBuilder()
            .setCustomId("ALBA_SELECT")
            .setPlaceholder("📌 오늘 근무 선택 (눌러주세요)")
            .addOptions(
                {
                    label: "👥 손님 상대하기",
                    description: "손님 맞이하고 돈 벌기",
                    value: "guest",
                    emoji: "🛍️"
                },
                {
                    label: "📦 폐기 정리",
                    description: "조용하지만 뼈 아픈 작업",
                    value: "stock",
                    emoji: "📦"
                },
                {
                    label: "🧹 기타 알바 (추가 예정)",
                    description: "언젠가 생길 일거리",
                    value: "etc",
                    emoji: "🧹"
                }
            );

        const row = new ActionRowBuilder().addComponents(select);

        await interaction.reply({
            embeds: [embed],
            components: [row]
        });
    }
};
