import { BigNumberish } from "ethers";

export type EvmAddress = string;

export type EvmMarketData = {
  starts_at: BigNumberish;
  ends_at: BigNumberish;
  buySellTimestamp: BigNumberish;
};

export type EvmPlayer = {
  prompt: string;
  result: string;
  balance: BigNumberish;
  isWinner: boolean;
};

export type RegisterArgs = {
  prompt: string;
};

export type EvmMarketContractValues = {
  startsAt: bigint;
  endsAt: bigint;
  price: bigint;
  collateralToken: EvmAddress;
  isOpen: boolean;
  isOver: boolean;
  isResolved: boolean;
  playersCount: bigint;
  winner: EvmAddress;
};
