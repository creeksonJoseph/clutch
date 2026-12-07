export function postGenKey(pid: string): string {
  return `post:${pid}:gen`;
}

export function genSigKey(gen: number): string {
  return `gen:${gen}:sig`;
}

export function genSummaryKey(gen: number): string {
  return `gen:${gen}:summary`;
}

export function genClosedKey(gen: number): string {
  return `gen:${gen}:closed`;
}

export function genSeededKey(gen: number): string {
  return `gen:${gen}:seeded`;
}

export function genCloseFlagKey(gen: number): string {
  return `gen:${gen}:closeflag`;
}

export function latestGenKey(): string {
  return 'latest:gen';
}

export function forgeKey(id: string): string {
  return `forge:${id}`;
}

export function forgeStatsKey(id: string): string {
  return `forge:${id}:stats`;
}

export function genForgeriesKey(gen: number): string {
  return `gen:${gen}:forgeries`;
}

export function genHumansKey(gen: number): string {
  return `gen:${gen}:humans`;
}

export function genUserJudgedKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:judged`;
}

export function genUserCaughtKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:caught`;
}

export function genUserSeenKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:seen`;
}

export function genUserForgeFlagKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:forgeflag`;
}

export function genUserForgeIdKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:forgeId`;
}

export function genUserOpenKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:open`;
}

export function roundKey(roundId: string): string {
  return `round:${roundId}`;
}

export function roundAnsweredKey(roundId: string): string {
  return `round:${roundId}:answered`;
}

export function userProfileKey(uid: string): string {
  return `user:${uid}:profile`;
}

export function cycleKey(date: string): string {
  return `cycle:${date}`;
}

export function botStatsKey(botId: string): string {
  return `bot:${botId}:stats`;
}

export function forgeBotInspectorsKey(forgeId: string): string {
  return `forge:${forgeId}:botInspectors`;
}

export function forgeBotLockKey(forgeId: string): string {
  return `forge:${forgeId}:botlock`;
}

export function forgeBotLogKey(forgeId: string): string {
  return `forge:${forgeId}:botLog`;
}

export function genBotsKey(gen: number): string {
  return `gen:${gen}:bots`;
}

export function genUserCycleKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:cycle`;
}

export function genUserCycleJudgedKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:cycleJudged`;
}

export function genUserCycleForgeFlagKey(gen: number, uid: string, cycle: number): string {
  return `gen:${gen}:u:${uid}:cycle:${cycle}:forgeflag`;
}

export function genUserForgeCountKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:forgeCount`;
}

export function genUserForgeIdsKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:forgeIds`;
}


export function genUserRivalsKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:rivals`;
}

export function genUserRivalStatsKey(gen: number, uid: string, rivalId: string): string {
  return `gen:${gen}:u:${uid}:rival:${rivalId}:stats`;
}


export function genUserSpotlightKey(gen: number, uid: string): string {
  return `gen:${gen}:u:${uid}:spotlight`;
}
