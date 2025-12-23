import mongoose from "mongoose";

const shopPurchaseLogSchema = new mongoose.Schema({
    userId: { type: String, required: true },          // 구매자 ID
    userTag: { type: String, required: true },         // 구매자 태그
    channelId: { type: String, required: true },       // 티켓 채널 ID
    channelName: { type: String, required: true },     // 티켓 채널명

    itemId: { type: String, required: true },
    itemName: { type: String, required: true },
    price: { type: Number, required: true },

    purchasedAt: { type: Date, default: Date.now }
}, { versionKey: false });

export default mongoose.model("ShopPurchaseLog", shopPurchaseLogSchema);
