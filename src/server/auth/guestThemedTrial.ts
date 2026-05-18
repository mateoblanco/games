import "server-only";

import { getRedis } from "@/server/redis";
import {
  ConflictDomainError,
  GuestThemedTrialExhaustedDomainError,
  RateLimitExceededDomainError,
} from "@/server/domain/errors";
import type { GuestThemedTrialGameType, GuestThemedTrialSnapshot } from "@/lib/user-profile";

const GUEST_THEMED_TRIAL_RESERVATION_TTL_SECONDS = 60 * 15;
const GUEST_THEMED_PREPARE_IP_LIMIT = 3;
const GUEST_THEMED_PREPARE_IP_WINDOW_SECONDS = 24 * 60 * 60;

type GuestThemedTrialReservation = {
  gameType: GuestThemedTrialGameType;
  reservedAt: string;
};

type GuestThemedTrialUsedState = {
  gameType: GuestThemedTrialGameType;
  usedAt: string;
};

const buildReservedTrialKey = (actorId: string) => `guest:themed-trial:reserved:${actorId}`;
const buildUsedTrialKey = (actorId: string) => `guest:themed-trial:used:${actorId}`;

const toDateKey = (value = new Date()) => {
  const normalized = new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  return normalized.toISOString().slice(0, 10);
};

const buildGuestPrepareIpKey = (ip: string, now = new Date()) =>
  `guest:themed-trial:prepare-ip:${ip}:${toDateKey(now)}`;

const createReservedState = (gameType: GuestThemedTrialGameType): GuestThemedTrialReservation => ({
  gameType,
  reservedAt: new Date().toISOString(),
});

const createUsedState = (gameType: GuestThemedTrialGameType): GuestThemedTrialUsedState => ({
  gameType,
  usedAt: new Date().toISOString(),
});

export const getGuestThemedTrialSnapshot = async (
  actorId: string | null
): Promise<GuestThemedTrialSnapshot> => {
  if (!actorId) {
    return {
      available: true,
      status: "available",
      usedGameType: null,
    };
  }

  const redis = getRedis();
  const [usedState, reservedState] = await Promise.all([
    redis.get<GuestThemedTrialUsedState>(buildUsedTrialKey(actorId)),
    redis.get<GuestThemedTrialReservation>(buildReservedTrialKey(actorId)),
  ]);

  if (usedState) {
    return {
      available: false,
      status: "used",
      usedGameType: usedState.gameType,
    };
  }

  if (reservedState) {
    return {
      available: true,
      status: "reserved",
      usedGameType: reservedState.gameType,
    };
  }

  return {
    available: true,
    status: "available",
    usedGameType: null,
  };
};

export const assertGuestThemedPrepareIpLimit = async (ip: string | null): Promise<void> => {
  if (!ip) {
    return;
  }

  const redis = getRedis();
  const key = buildGuestPrepareIpKey(ip);
  const count = await redis.incr(key);

  if (count === 1) {
    await redis.expire(key, GUEST_THEMED_PREPARE_IP_WINDOW_SECONDS);
  }

  if (count > GUEST_THEMED_PREPARE_IP_LIMIT) {
    throw new RateLimitExceededDomainError();
  }
};

export const reserveGuestThemedTrial = async (params: {
  actorId: string;
  gameType: GuestThemedTrialGameType;
}): Promise<void> => {
  const redis = getRedis();
  const usedKey = buildUsedTrialKey(params.actorId);
  const reservedKey = buildReservedTrialKey(params.actorId);
  const [usedState, reservedState] = await Promise.all([
    redis.get<GuestThemedTrialUsedState>(usedKey),
    redis.get<GuestThemedTrialReservation>(reservedKey),
  ]);

  if (usedState) {
    throw new GuestThemedTrialExhaustedDomainError();
  }

  if (reservedState) {
    throw new ConflictDomainError("Themed game is being prepared, please try again shortly", "GAME_PREPARING");
  }

  const reserved = await redis.set(reservedKey, createReservedState(params.gameType), {
    nx: true,
    ex: GUEST_THEMED_TRIAL_RESERVATION_TTL_SECONDS,
  });

  if (!reserved) {
    const usedAfterRace = await redis.get<GuestThemedTrialUsedState>(usedKey);
    if (usedAfterRace) {
      throw new GuestThemedTrialExhaustedDomainError();
    }

    throw new ConflictDomainError("Themed game is being prepared, please try again shortly", "GAME_PREPARING");
  }
};

export const releaseGuestThemedTrialReservation = async (actorId: string): Promise<void> => {
  const redis = getRedis();
  await redis.del(buildReservedTrialKey(actorId));
};

export const consumeGuestThemedTrialReservation = async (params: {
  actorId: string;
  gameType: GuestThemedTrialGameType;
}): Promise<void> => {
  const redis = getRedis();
  const usedKey = buildUsedTrialKey(params.actorId);
  const reservedKey = buildReservedTrialKey(params.actorId);
  const [usedState, reservedState] = await Promise.all([
    redis.get<GuestThemedTrialUsedState>(usedKey),
    redis.get<GuestThemedTrialReservation>(reservedKey),
  ]);

  if (usedState) {
    throw new GuestThemedTrialExhaustedDomainError();
  }

  if (!reservedState) {
    throw new ConflictDomainError("Prepared themed game is no longer available", "PREPARED_GAME_EXPIRED");
  }

  await redis.set(usedKey, createUsedState(params.gameType));
  await redis.del(reservedKey);
};

export const revertConsumedGuestThemedTrial = async (actorId: string): Promise<void> => {
  const redis = getRedis();
  await redis.del(buildUsedTrialKey(actorId));
};
