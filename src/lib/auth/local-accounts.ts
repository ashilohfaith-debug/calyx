export const LOCAL_TEAM_ACCOUNTS = [
  { username: "shiloh", displayName: "Shiloh", initials: "SH", color: "#5BB5C0" },
  { username: "kevin", displayName: "Kevin", initials: "KV", color: "#F59E0B" },
  { username: "leela", displayName: "Leela", initials: "LL", color: "#34D399" },
] as const;

export type LocalUsername = (typeof LOCAL_TEAM_ACCOUNTS)[number]["username"];

const LOCAL_PREVIEW_PASSCODE = "123";

export function verifyLocalAccount(
  usernameInput: string,
  passwordInput: string
): (typeof LOCAL_TEAM_ACCOUNTS)[number] | null {
  const normalized = usernameInput.trim().toLowerCase();
  const match = LOCAL_TEAM_ACCOUNTS.find((acc) => acc.username === normalized);
  if (!match) return null;
  if (passwordInput !== LOCAL_PREVIEW_PASSCODE) return null;
  return match;
}
