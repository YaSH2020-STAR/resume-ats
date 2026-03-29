export function parseExperienceLevel(description = "", title = "") {
  const text = `${description} ${title}`.toLowerCase();

  // Extract years of experience mentioned
  const yearsMatch = text.match(/(\d+)\+?\s*years?/i);
  const years = yearsMatch ? parseInt(yearsMatch[1], 10) : null;

  // Senior indicators
  const seniorKeywords = /\b(senior|staff|principal|director|vp|vice president|head of|lead|architect|manager)\b/i;

  // Early career indicators
  const earlyKeywords = /\b(junior|entry.?level|intern|internship|associate|graduate|new grad|0-2|1-2)\b/i;

  // Mid-level indicators
  const midKeywords = /\b(mid.?level|mid level|intermediate|3-5|3-6|4-6)\b/i;

  if (
    seniorKeywords.test(text) ||
    (years !== null && years >= 7)
  ) {
    return "senior";
  }

  if (
    earlyKeywords.test(text) ||
    (years !== null && years <= 2)
  ) {
    return "early";
  }

  if (
    midKeywords.test(text) ||
    (years !== null && years >= 3 && years <= 6)
  ) {
    return "mid";
  }

  return "mid"; // default
}

export function experienceBadge(level) {
  const badges = {
    senior: { emoji: "🏆", label: "Senior Level" },
    mid: { emoji: "⚡", label: "Mid Level" },
    early: { emoji: "🌱", label: "Early Career" },
  };
  return badges[level] || badges.mid;
}
