const VIP_TIERS = [
    { level: "Myth", min: 10000000 },
    { level: "Royal", min: 3000000 },
    { level: "Diamond", min: 1000000 },
    { level: "Gold", min: 300000 },
    { level: "Silver", min: 150000 },
    { level: "Bronze", min: 50000 },
    { level: "Normal", min: 0 }
];

export function getVipLevel(totalAsset) {

    for (const tier of VIP_TIERS) {
        if (totalAsset >= tier.min) return tier.level;
    }
    return "Normal";
}

export async function updateVip(user) {
    const total = user.balance + user.saving.amount;

    const newLevel = getVipLevel(total);

    if (user.vip.level !== newLevel) {
        user.vip.level = newLevel;
        user.vip.lastUpdate = new Date();
        await user.save();
        return newLevel;
    }

    return null;
}
