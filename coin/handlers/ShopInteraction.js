import {
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder
} from "discord.js";

import ShopItem from "../models/ShopItem.js";
import User from "../schema/User.js";

export async function handleShopInteraction(interaction) {

    /* =====================================================
       🛒 상품 목록 보기
       ▶ 기존 상점 임베드 유지
       ▶ 새 메시지로 목록 출력
    ===================================================== */
    if (interaction.isButton() && interaction.customId === "SHOP_VIEW_ITEMS") {

        const items = await ShopItem.find();

        const availableItems = items.filter(item => {
            if (item.type === "NORMAL") return true;
            if (item.type === "GIFTICON" && item.codes.length > 0) return true;
            return false;
        });

        if (availableItems.length === 0) {
            return interaction.reply({
                content: "📦 현재 구매 가능한 상품이 없습니다.",
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle("🛒 디코마켓 상품 목록")
            .setDescription("구매할 상품을 선택하세요.")
            .setColor("#3498db");

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId(`SHOP_SELECT:${interaction.user.id}`)
            .setPlaceholder("상품 선택")
            .addOptions(
                availableItems.map(item => ({
                    label: item.name,
                    value: item.id,
                    description: `${item.price.toLocaleString()}원`,
                    emoji: item.emoji
                }))
            );

        return interaction.reply({
            embeds: [embed],
            components: [
                new ActionRowBuilder().addComponents(selectMenu)
            ]
        });
    }

    /* =====================================================
       📋 상품 선택 → 구매 확인 (같은 메시지에서 update)
    ===================================================== */
    if (interaction.isStringSelectMenu()) {

        const [action, ownerId] = interaction.customId.split(":");
        if (action !== "SHOP_SELECT") return;

        if (ownerId !== interaction.user.id) {
            return interaction.reply({
                content: "❌ 이 선택은 본인만 할 수 있습니다.",
                ephemeral: true
            });
        }

        const item = await ShopItem.findById(interaction.values[0]);
        if (!item) {
            return interaction.reply({
                content: "❌ 상품을 찾을 수 없습니다.",
                ephemeral: true
            });
        }

        const embed = new EmbedBuilder()
            .setTitle("🧾 구매 확인")
            .setColor("#f1c40f")
            .setDescription(
                `${item.emoji} **${item.name}**\n` +
                `💰 가격: ${item.price.toLocaleString()}원\n\n` +
                `정말 구매하시겠습니까?`
            );

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`BUY_YES:${interaction.user.id}:${item.id}`)
                .setLabel("✅ 예")
                .setStyle(ButtonStyle.Success),
            new ButtonBuilder()
                .setCustomId(`BUY_NO:${interaction.user.id}`)
                .setLabel("❌ 아니요")
                .setStyle(ButtonStyle.Danger)
        );

        return interaction.update({
            embeds: [embed],
            components: [row]
        });
    }

    /* =====================================================
       💳 구매 처리
    ===================================================== */
    if (interaction.isButton()) {

        const [action, ownerId, itemId] = interaction.customId.split(":");

        if (ownerId && ownerId !== interaction.user.id) {
            return interaction.reply({
                content: "❌ 본인만 구매할 수 있습니다.",
                ephemeral: true
            });
        }

        /* ❌ 구매 취소 */
        if (action === "BUY_NO") {
            return interaction.update({
                content: "❌ 구매가 취소되었습니다.",
                embeds: [],
                components: []
            });
        }

        /* ✅ 구매 확정 */
        if (action === "BUY_YES") {

            const item = await ShopItem.findById(itemId);
            if (!item) {
                return interaction.reply({
                    content: "❌ 상품이 존재하지 않습니다.",
                    ephemeral: true
                });
            }

            if (item.type === "GIFTICON" && item.codes.length === 0) {
                return interaction.reply({
                    content: "❌ 해당 기프티콘은 품절되었습니다.",
                    ephemeral: true
                });
            }

            let user = await User.findOne({ userId: interaction.user.id });
            if (!user) {
                user = await User.create({
                    userId: interaction.user.id,
                    balance: 0
                });
            }

            if (user.balance < item.price) {
                return interaction.reply({
                    content: "💸 잔액이 부족합니다.",
                    ephemeral: true
                });
            }

            /* 💰 금액 차감 */
            user.balance -= item.price;
            await user.save();

            /* 🎁 기프티콘 */
            if (item.type === "GIFTICON") {
                const code = item.codes.shift();
                await item.save();

                await interaction.user.send(
                    `🎁 **${item.name} 기프티콘 코드**\n\n${code}`
                );
            }

            return interaction.update({
                embeds: [
                    new EmbedBuilder()
                        .setTitle("✅ 구매 완료")
                        .setColor("#2ecc71")
                        .setDescription("구매가 완료되었습니다.\nDM을 확인해주세요.")
                ],
                components: []
            });
        }
    }

    return false;
}
