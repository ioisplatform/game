import { PartyGameId } from '../types/playHub';

export interface ParsedGameInvite {
  roomId: string;
  gameId: PartyGameId;
  roomName: string;
  gameTitle: string;
}

const INVITE_PREFIX = '[[IOIS_INVITE:';
const INVITE_SUFFIX = ']]';

const VALID_GAME_IDS = new Set<string>([
  'draw_guess',
  'whos_spy',
  'space_werewolf',
  'mic_grab',
  'ludo_dice',
  'gobang',
  'bomb_cats',
  'oh_my_card',
  'tic_tac_toe',
  'quiz_battle',
  'color_arena',
  'tile_connect',
  'reflex_math',
  'kbc_crorepati',
]);

export function encodeGameInviteToken(invite: ParsedGameInvite): string {
  const safeRoomId = encodeURIComponent((invite.roomId || 'club-official-voice').trim());
  const safeGameId = encodeURIComponent(VALID_GAME_IDS.has(invite.gameId) ? invite.gameId : 'ludo_dice');
  const safeRoomName = encodeURIComponent((invite.roomName || 'IOIS Party Club').trim().slice(0, 48));
  const safeGameTitle = encodeURIComponent((invite.gameTitle || 'Live Party Game').trim().slice(0, 40));
  return `${INVITE_PREFIX}${safeRoomId}|${safeGameId}|${safeRoomName}|${safeGameTitle}${INVITE_SUFFIX}`;
}

export function parseGameInviteToken(rawText?: string | null): ParsedGameInvite | null {
  if (!rawText) return null;
  const trimmed = rawText.trim();
  const start = trimmed.indexOf(INVITE_PREFIX);
  if (start === -1) return null;
  const end = trimmed.indexOf(INVITE_SUFFIX, start + INVITE_PREFIX.length);
  if (end === -1) return null;

  const body = trimmed.slice(start + INVITE_PREFIX.length, end);
  const parts = body.split('|');
  if (parts.length < 4) return null;

  try {
    const roomId = decodeURIComponent(parts[0] || '').trim();
    const gameIdRaw = decodeURIComponent(parts[1] || '').trim();
    const roomName = decodeURIComponent(parts[2] || '').trim();
    const gameTitle = decodeURIComponent(parts[3] || '').trim();
    if (!roomId || !roomName) return null;
    const gameId = (VALID_GAME_IDS.has(gameIdRaw) ? gameIdRaw : 'ludo_dice') as PartyGameId;
    return {
      roomId,
      gameId,
      roomName,
      gameTitle: gameTitle || 'Live Party Game',
    };
  } catch {
    return null;
  }
}

export function stripGameInviteToken(rawText?: string | null): string {
  if (!rawText) return '';
  return rawText.replace(/\[\[IOIS_INVITE:[^\]]+\]\]/g, '').trim();
}
