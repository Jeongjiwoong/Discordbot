import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
    type: { type: String, required: true },
    amount: { type: Number, required: true },
    partner: { type: String, default: null },
    timestamp: { type: Date, default: Date.now }
});

const userSchema = new mongoose.Schema({
    userId: { type: String, required: true, unique: true },
    balance: { type: Number, default: 5000 },

    daily: {
        lastClaim: { type: Date, default: null },
        count: { type: Number, default: 0 },
        month: { type: Number, default: null },
        monthRewardGiven: { type: Boolean, default: false }
    },

    transactions: { type: [transactionSchema], default: [] },

    saving: {
        enabled: { type: Boolean, default: false },
        amount: { type: Number, default: 0 },
        interestRate: { type: Number, default: 0.10 },
        lastApplied: { type: Date, default: null }
    },

    loan: {
        amount: { type: Number, default: 0 },
        interestRate: { type: Number, default: 0.15 },
        lastInterestApplied: { type: Date, default: null },

        createdAt: { type: Date, default: null },
        lastRepayDate: { type: Date, default: null }
    },

    credit: {
        score: { type: Number, default: 500 },
        grade: { type: String, default: "A" }
    },

    vip: {
        level: { type: String, default: "Normal" },
        subscription: { type: String, default: "NONE" }, // ✔ ADDED
        lastUpdate: { type: Date, default: null }
    },
    achievements: {
        type: [String],
        default: []
    },
    guestCategoriesMet: {
        type: [String],
        default: []
    }
},
    { versionKey: false });

export default mongoose.model("User", userSchema);
