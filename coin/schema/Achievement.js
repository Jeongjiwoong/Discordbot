import mongoose from "mongoose";

const achievementSchema = new mongoose.Schema({
    id: {
        type: String,
        required: true,
        unique: true
    },
    name: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    condition: {
        type: Object,
        required: true
    },

    // 업적 카테고리 (변경 없음)
    type: {
        type: String,
        enum: ["general", "guest_group", "guest_single", "saving"],
        default: "general"
    },

    // ★ 업적 희귀도 (epic 추가)
    rarity: {
        type: String,
        enum: ["common", "rare", "epic", "legendary", "secret"],  // ← 수정
        default: "common"
    }
});

export default mongoose.model("Achievement", achievementSchema);
