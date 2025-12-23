// utils/log.js
import { EmbedBuilder } from "discord.js";

/* ============================
    공용 helpers
============================= */

function getChannel(guild, channelId) {
    if (!guild) return null;
    const ch = guild.channels.cache.get(channelId);
    return ch || null;
}

/* ============================
    경고 로그 (지급/제거/초기화)
    = 타임아웃 채널 사용
============================= */

export async function logWarning(guild, target, count, reason) {
    const channelId = process.env.TIMEOUT_LOG_CHANNEL;
    const ch = getChannel(guild, channelId);
    if (!ch) return;

    const embed = new EmbedBuilder()
        .setTitle("⚠ 경고 부여")
        .addFields(
            { name: "유저", value: `<@${target.id}>` },
            { name: "사유", value: reason },
            { name: "누적 경고", value: `${count}회` }
        )
        .setColor("#ffcc00")
        .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(() => { });
}

export async function logWarningRemove(guild, target, count) {
    const channelId = process.env.TIMEOUT_LOG_CHANNEL;
    const ch = getChannel(guild, channelId);
    if (!ch) return;

    const embed = new EmbedBuilder()
        .setTitle("🔄 경고 제거됨")
        .addFields(
            { name: "유저", value: `<@${target.id}>` },
            { name: "남은 경고", value: `${count}회` }
        )
        .setColor("#ffaa00")
        .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(() => { });
}

export async function logWarningReset(guild, target) {
    const channelId = process.env.TIMEOUT_LOG_CHANNEL;
    const ch = getChannel(guild, channelId);
    if (!ch) return;

    const embed = new EmbedBuilder()
        .setTitle("🧹 경고 초기화")
        .setDescription(`<@${target.id}> 경고 기록이 초기화되었습니다.`)
        .setColor("#00ccff")
        .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(() => { });
}

/* ============================
    타임아웃 로그
============================= */

export async function logTimeout(guild, target, minutes, reason) {
    const channelId = process.env.TIMEOUT_LOG_CHANNEL;
    const ch = getChannel(guild, channelId);
    if (!ch) return;

    const embed = new EmbedBuilder()
        .setTitle("⏳ 타임아웃 적용")
        .addFields(
            { name: "유저", value: `<@${target.id}>` },
            { name: "기간", value: `${minutes}분`, inline: true },
            { name: "사유", value: reason }
        )
        .setColor("#ff8800")
        .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(() => { });
}

/* ============================
    차단 로그
============================= */

export async function logBan(guild, target, reason, type = "manual") {
    const channelId = process.env.BAN_LOG_CHANNEL;
    const ch = getChannel(guild, channelId);
    if (!ch) return;

    const embed = new EmbedBuilder()
        .setTitle(type === "auto" ? "🚫 자동 차단됨" : "🚫 차단됨")
        .setDescription(`<@${target.id}>`)
        .addFields({ name: "사유", value: reason })
        .setColor("#ff0000")
        .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(() => { });
}

/* ============================
    차단 해제 로그
============================= */

export async function logUnban(guild, userId) {
    const channelId = process.env.BAN_LOG_CHANNEL;
    const ch = getChannel(guild, channelId);
    if (!ch) return;

    const embed = new EmbedBuilder()
        .setTitle("☑ 차단 해제됨")
        .setDescription(`ID: ${userId}`)
        .setColor("#44cc44")
        .setTimestamp();

    await ch.send({ embeds: [embed] }).catch(() => { });
}

/* ============================
    추가 punishment 로그 (선택 기능)
============================= */

export async function logPunishment({ type, moderator, target, reason }) {
    const embed = new EmbedBuilder()
        .setTitle(`🚫 ${type}`)
        .addFields(
            { name: "대상", value: `<@${target.id}>` },
            { name: "사유", value: reason },
            { name: "처리자", value: `<@${moderator.id}>` }
        )
        .setTimestamp();

    const channel = await moderator.guild.channels.fetch(process.env.LOG_CHANNEL_ID)
        .catch(() => null);

    if (channel) {
        channel.send({ embeds: [embed] });
    }
}
