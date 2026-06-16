import React, { useState } from "react";
import { BrowserProvider, Eip1193Provider } from "ethers";

import { useToastContext } from "hooks/useToastContext/useToastContext";
import { Typography } from "ui/typography/Typography";
import { EvmMarketContract } from "providers/evm/contracts/market/contract";
import { EvmMarketContractValues, RegisterArgs, EvmAddress } from "providers/evm/contracts/market/market.types";

import { EvmMarketContractContext } from "./EvmMarketContractContext";
import {
  EvmMarketContractContextActions,
  EvmMarketContractContextControllerProps,
} from "./EvmMarketContractContext.types";

export const EvmMarketContractContextController = ({
  children,
  marketId,
}: EvmMarketContractContextControllerProps) => {
  const [marketContractValues, setMarketContractValues] = useState<EvmMarketContractValues | undefined>(undefined);
  const [actions, setActions] = useState<EvmMarketContractContextActions>({
    fetchMarketContractValues: { isLoading: false },
    register: { isLoading: false, success: false },
    reveal: { isLoading: false, success: false },
    resolve: { isLoading: false, success: false },
  });

  const toast = useToastContext();

  const getProvider = (): BrowserProvider => {
    const win = window as Window & { ethereum?: Eip1193Provider };

    if (typeof window === "undefined" || !win.ethereum) {
      throw new Error("ERR_EVM_NO_PROVIDER");
    }

    return new BrowserProvider(win.ethereum);
  };

  const getReadonlyContract = (): EvmMarketContract => {
    const provider = getProvider();
    return EvmMarketContract.loadFromProvider(marketId, provider);
  };

  const getSignerContract = async (): Promise<EvmMarketContract> => {
    const provider = getProvider();
    return EvmMarketContract.loadFromSigner(marketId, provider);
  };

  const fetchMarketContractValues = async (): Promise<void> => {
    setActions((prev) => ({
      ...prev,
      fetchMarketContractValues: { isLoading: true },
    }));

    try {
      const contract = getReadonlyContract();
      const values = await contract.getMarketContractValues();
      setMarketContractValues(values);
    } catch {
      toast.trigger({
        variant: "error",
        withTimeout: true,
        title: "Failed to fetch market data",
        children: <Typography.Text>Try refreshing the page, or check your internet connection.</Typography.Text>,
      });
    }

    setActions((prev) => ({
      ...prev,
      fetchMarketContractValues: { isLoading: false },
    }));
  };

  const register = async (args: RegisterArgs): Promise<void> => {
    setActions((prev) => ({
      ...prev,
      register: { isLoading: true, success: false },
    }));

    try {
      if (!marketContractValues?.collateralToken) {
        throw new Error("ERR_EVM_COLLATERAL_TOKEN_NOT_LOADED");
      }

      const contract = await getSignerContract();
      await contract.register(marketContractValues.collateralToken, args);

      setActions((prev) => ({
        ...prev,
        register: { isLoading: false, success: true },
      }));

      toast.trigger({
        variant: "confirmation",
        withTimeout: true,
        title: "Prompt submitted",
        children: <Typography.Text>Your prompt has been registered successfully.</Typography.Text>,
      });
    } catch {
      setActions((prev) => ({
        ...prev,
        register: { isLoading: false, success: false },
      }));

      toast.trigger({
        variant: "error",
        withTimeout: true,
        title: "Failed to submit prompt",
        children: (
          <Typography.Text>Check your wallet connection and ERC20 token balance, then try again.</Typography.Text>
        ),
      });
    }
  };

  const reveal = async (players: EvmAddress[], results: string[]): Promise<void> => {
    setActions((prev) => ({
      ...prev,
      reveal: { isLoading: true, success: false },
    }));

    try {
      const contract = await getSignerContract();
      await contract.reveal(players, results);

      setActions((prev) => ({
        ...prev,
        reveal: { isLoading: false, success: true },
      }));

      toast.trigger({
        variant: "confirmation",
        withTimeout: true,
        title: "Results revealed",
        children: <Typography.Text>Game results have been revealed.</Typography.Text>,
      });
    } catch {
      setActions((prev) => ({
        ...prev,
        reveal: { isLoading: false, success: false },
      }));

      toast.trigger({
        variant: "error",
        withTimeout: true,
        title: "Failed to reveal results",
        children: <Typography.Text>Check your wallet connection and try again.</Typography.Text>,
      });
    }
  };

  const resolve = async (winner: EvmAddress): Promise<void> => {
    setActions((prev) => ({
      ...prev,
      resolve: { isLoading: true, success: false },
    }));

    try {
      const contract = await getSignerContract();
      await contract.resolve(winner);

      setActions((prev) => ({
        ...prev,
        resolve: { isLoading: false, success: true },
      }));

      toast.trigger({
        variant: "confirmation",
        withTimeout: true,
        title: "Game resolved",
        children: <Typography.Text>The game has been resolved and the winner has been set.</Typography.Text>,
      });
    } catch {
      setActions((prev) => ({
        ...prev,
        resolve: { isLoading: false, success: false },
      }));

      toast.trigger({
        variant: "error",
        withTimeout: true,
        title: "Failed to resolve game",
        children: <Typography.Text>Check your wallet connection and try again.</Typography.Text>,
      });
    }
  };

  const props = {
    marketId,
    marketContractValues,
    fetchMarketContractValues,
    register,
    reveal,
    resolve,
    actions,
  };

  return <EvmMarketContractContext.Provider value={props}>{children}</EvmMarketContractContext.Provider>;
};
