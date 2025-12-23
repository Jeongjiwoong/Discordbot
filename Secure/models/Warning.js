import mongoose from "mongoose";

const warningSchema = new mongoose.Schema({
    guildId: String,
    userId: String,
    count: { type: Number, default: 0 },
    lastReason: { type: String, default: "" },
    updatedAt: { type: Date, default: Date.now }
});

export default mongoose.model("Warning", warningSchema);
