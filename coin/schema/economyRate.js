import mongoose from "mongoose";

const economyRateSchema = new mongoose.Schema({
    savingRate: { type: Number, default: 0.025 }, // 2.5%
    loanRate: { type: Number, default: 0.072 },   // 7.2%
    updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model("EconomyRate", economyRateSchema);
