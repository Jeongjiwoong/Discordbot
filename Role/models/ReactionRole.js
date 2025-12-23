import mongoose from "mongoose";

const ReactionRoleSchema = new mongoose.Schema({
    msgId: { type: String, required: true },
    type: { type: String, required: true },
    emojiName: { type: String, required: true },
    emojiId: { type: String },
    roleId: { type: String, required: true }
});

export default mongoose.model("ReactionRole", ReactionRoleSchema);