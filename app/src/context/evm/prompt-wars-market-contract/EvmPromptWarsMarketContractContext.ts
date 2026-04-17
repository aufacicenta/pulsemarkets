import { createContext } from "react";
import { EvmMarketContract } from "providers/evm/contracts/prompt-wars/contract";
import { EvmMarketContractValues } from "providers/evm/contracts/prompt-wars/market.types";

export type EvmPromptWarsMarketContractContextActions = {
  fetchMarketContractValues: { isLoading: boolean };
  register: { isLoading: boolean; success: boolean };
  sell: { isLoading: boolean; success: boolean };
};

export type EvmPromptWarsMarketContractContextType = {
  fetchMarketContractValues: () => Promise<void>;
  register: (prompt: string) => Promise<void>;
  sell: () => Promise<void>;
  actions: EvmPromptWarsMarketContractContextActions;
  marketAddress: string;
  marketContractValues?: EvmMarketContractValues;
};

export const EvmPromptWarsMarketContractContext =
  createContext<EvmPromptWarsMarketContractContextType | undefined>(undefined);