import { BigNumber, ContractTransaction, providers, Signer } from "ethers";

export type Address = string;
export type Timestamp = BigNumber;
export type WrappedBalance = BigNumber;

export type EthereumProvider = providers.ExternalProvider & {
  request?: (request: { method: string; params?: unknown[] }) => Promise<unknown>;
};

export type MarketData = {
  imageUri: string;
  startsAt: Timestamp;
  endsAt: Timestamp;
};

export type Fees = {
  price: WrappedBalance;
  feeRatio: WrappedBalance;
  claimedAt: Timestamp;
};

export type Management = {
  daoAccountId: string;
  marketCreatorAccountId: string;
  selfDestructWindow: Timestamp;
  buySellThreshold: BigNumber;
};

export type CollateralToken = {
  id: Address;
  balance: WrappedBalance;
  decimals: BigNumber;
  feeBalance: WrappedBalance;
};

export type Resolution = {
  window: Timestamp;
  revealWindow: Timestamp;
  resolvedAt: Timestamp;
  playerId: Address;
};

export type Player = {
  id: Address;
  prompt: string;
  outputImgUri: string;
  result: string;
  balance: WrappedBalance;
};

export type AmountMintable = {
  amountMintable: WrappedBalance;
  fee: WrappedBalance;
};

export type RegisterArgs = {
  prompt: string;
  collateralTokenAddress?: Address;
  amount?: BigNumber;
};

export type RegisterResult = {
  approve?: ContractTransaction;
  register: ContractTransaction;
};

export type MarketContractConnection = Signer | providers.Provider;
