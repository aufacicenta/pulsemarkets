import { Market } from "./Market";

export type EvmMarketData = {
  imageUri: string;
  startsAt: number;
  endsAt: number;
};

export type EvmResolution = {
  window: bigint;
  revealWindow: bigint;
  resolvedAt: bigint;
  playerId: string;
};

export type EvmFees = {
  price: bigint;
  feeRatio: bigint;
  claimedAt: bigint;
};

export type EvmManagement = {
  daoAccountId: string;
  marketCreatorAccountId: string;
  selfDestructWindow: bigint;
  buySellThreshold: bigint;
};

export type EvmCollateralToken = {
  id: string;
  balance: bigint;
  decimals: bigint;
  feeBalance: bigint;
};

export type EvmPlayer = {
  id: string;
  prompt: string;
  outputImgUri: string;
  result: string;
  balance: bigint;
};

export type EvmMarketContractValues = {
  market: EvmMarketData;
  resolution: EvmResolution;
  fees: EvmFees;
  management: EvmManagement;
  collateralToken: EvmCollateralToken;
  isResolved: boolean;
  isRevealWindowExpired: boolean;
  isResolutionWindowExpired: boolean;
  isExpiredUnresolved: boolean;
  isBeforeMarketEnds: boolean;
  playersCount: number;
  currentPlayer?: EvmPlayer;
  status: EvmMarketContractStatus;
};

export enum EvmMarketContractStatus {
  LOADING = "Loading",
  OPEN = "Open",
  REVEALING = "Revealing",
  RESOLVING = "Resolving",
  RESOLVED = "Resolved",
  UNRESOLVED = "Unresolved",
  CLOSED = "Closed",
}