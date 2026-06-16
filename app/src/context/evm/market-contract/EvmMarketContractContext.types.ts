import { ReactNode } from "react";

import { EvmAddress, EvmMarketContractValues, RegisterArgs } from "providers/evm/contracts/market/market.types";

export type EvmMarketContractContextControllerProps = {
  marketId: EvmAddress;
  children: ReactNode;
};

export type EvmMarketContractContextActions = {
  fetchMarketContractValues: { isLoading: boolean };
  register: { isLoading: boolean; success: boolean };
  reveal: { isLoading: boolean; success: boolean };
  resolve: { isLoading: boolean; success: boolean };
};

export type EvmMarketContractContextType = {
  marketId: EvmAddress;
  marketContractValues?: EvmMarketContractValues;
  fetchMarketContractValues: () => Promise<void>;
  register: (args: RegisterArgs) => Promise<void>;
  reveal: (players: EvmAddress[], results: string[]) => Promise<void>;
  resolve: (winner: EvmAddress) => Promise<void>;
  actions: EvmMarketContractContextActions;
};
