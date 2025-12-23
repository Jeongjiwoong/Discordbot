import mongoose from "mongoose";

const albaLogSchema = new mongoose.Schema({
    userId: String,
    username: String,
    delta: Number,
    balance: Number,
    reason: String,
    timestamp: { type: Date, default: Date.now }
});

export default mongoose.model("AlbaLog", albaLogSchema);
