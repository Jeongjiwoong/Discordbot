import mongoose from "mongoose";

const ShopItemSchema = new mongoose.Schema({
    name: String,
    price: Number,
    emoji: { type: String, default: "📦" },
    description: String,

    type: {
        type: String,
        enum: ["NORMAL", "GIFTICON"],
        default: "NORMAL"
    },

    // 🎁 기프티콘 코드 (1회용)
    codes: {
        type: [String],
        default: []
    },

    createdAt: { type: Date, default: Date.now }
});

export default mongoose.model("ShopItem", ShopItemSchema);
