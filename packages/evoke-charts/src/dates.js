// ─── 日期输入统一解析（日历热力 / 甘特 / 时间轴共用） ───
// 纯日期字符串 `YYYY-MM-DD` 按「本地日历日」解析（new Date(y, m-1, d)），
// 不再走 Date.parse 的 UTC 午夜语义——后者在 UTC 负偏移时区会被本地 getter
// 显示成前一天，导致日期标签、星期对齐与今日格整体错位。
// 带时间/时区的完整 ISO 字符串仍按标准 Date.parse 解析；number 视为毫秒时间戳。

const DATE_ONLY_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})$/;

/**
 * 解析日期输入为毫秒时间戳；无法解析返回 null。
 * 接受 string（YYYY-MM-DD / 完整 ISO 等可解析格式）、number（时间戳）、Date。
 */
export function parseDateLike(value) {
  if (value instanceof Date) {
    const t = value.getTime();
    return Number.isNaN(t) ? null : t;
  }
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value !== "string") return null;
  const s = value.trim();
  if (s === "") return null;
  const m = DATE_ONLY_RE.exec(s);
  if (m) {
    const year = Number(m[1]);
    const month = Number(m[2]);
    const day = Number(m[3]);
    const d = new Date(year, month - 1, day);
    // 拒绝 2026-02-31 这类会被 Date 自动进位的非法日期
    if (d.getFullYear() !== year || d.getMonth() !== month - 1 || d.getDate() !== day) return null;
    return d.getTime();
  }
  const t = Date.parse(s);
  return Number.isNaN(t) ? null : t;
}
