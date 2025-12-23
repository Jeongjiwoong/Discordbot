import mongoose from "mongoose";

const StockItemSchema = new mongoose.Schema({
    name: { type: String, required: true },
    emoji: { type: String, default: "📦" }
}, { versionKey: false });

export default mongoose.model("StockItem", StockItemSchema);
