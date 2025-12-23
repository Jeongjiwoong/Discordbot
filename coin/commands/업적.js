import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from "discord.js";
import User from "../schema/User.js";
import Achievement from "../schema/Achievement.js";

const PAGE_SIZE = 5;

// 희귀도 라벨 + 이모지 테이블
const rarityStyle = {
    common: { label: "COMMON", icon: "⚪" },
    rare: { label: "RARE", icon: "🟩" },
    epic: { label: "EPIC", icon: "🟪" },
    legendary: { label: "LEGENDARY", icon: "🟧" }
};

// 업적 타입 이모지
const typeIcon = {
    general: "📌",
    saving: "💰",
    guest_group: "👥",
    guest_single: "🧍",
    secret: "✨"
};

export default {
    data: new SlashCommandBuilder()
        .setName("업적")
        .setDescription("📜 나의 업적 목록을 확인합니다."),

    async execute(interaction) {

        const user = await User.findOne({ userId: interaction.user.id }) || await User.create({ userId: interaction.user.id });
        const achievements = await Achievement.find();

        // 기존 정렬 유지
        const sorted = achievements.sort((a, b) => {
            const order = { guest_group: 1, guest_single: 2, saving: 3, general: 4 };
            return order[a.type] - order[b.type];
        });

        const unlocked = sorted.filter(a => user.achievements.includes(a.id));
        const locked = sorted.filter(a => !user.achievements.includes(a.id));

        let page = 0;
        const totalPages = Math.ceil(sorted.length / PAGE_SIZE);

        const buildEmbed = () => {
            const start = page * PAGE_SIZE;
            const sliced = [...unlocked, ...locked].slice(start, start + PAGE_SIZE);

            const embed = new EmbedBuilder()
                .setTitle(`🏆 ${interaction.user.username}님의 업적`)
                .setColor("#FFD700")
                .setFooter({ text: `페이지 ${page + 1} / ${totalPages}` });

            sliced.forEach(a => {

                // 이미 해금된 업적
                if (unlocked.includes(a)) {
                    const rarity = rarityStyle[a.rarity] ?? rarityStyle.common;
                    const icon = typeIcon[a.type] ?? "📌";

                    embed.addFields({
                        name: `${rarity.icon} ${rarity.label} | ${icon} ${a.name}`,
                        value: `> ${a.description}`
                    });

                    // 잠긴 업적 UI
                } else {
                    embed.addFields({
                        name: `🔒 LOCKED | ❓ ???`,
                        value: `> 조건 미공개`
                    });
                }
            });

            return embed;
        };

        const buttons = () => new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId("prev").setEmoji("⬅").setStyle(ButtonStyle.Secondary).setDisabled(page === 0),
            new ButtonBuilder().setCustomId("next").setEmoji("➡").setStyle(ButtonStyle.Secondary).setDisabled(page === totalPages - 1)
        );

        await interaction.reply({
            embeds: [buildEmbed()],
            components: [buttons()]
        });

        const collector = interaction.channel.createMessageComponentCollector({
            filter: i => i.user.id === interaction.user.id,
            time: 60000
        });

        collector.on("collect", async btn => {
            if (btn.customId === "prev") page--;
            if (btn.customId === "next") page++;

            await btn.update({ embeds: [buildEmbed()], components: [buttons()] });
        });
    }
};
