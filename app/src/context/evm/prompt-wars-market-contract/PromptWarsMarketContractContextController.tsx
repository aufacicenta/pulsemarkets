import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import { useAccount } from "wagmi";
import { useRouter } from "next/router";

import { EvmMarketContract } from "providers/evm/contracts/prompt-wars/contract";
import { useRoutes } from "hooks/useRoutes/useRoutes";
import { useToastContext } from "hooks/useToastContext/useToastContext";
import { Typography } from "ui/typography/Typography";
import currency from "providers/currency";

import { PromptWarsMarketContractContext } from "./PromptWarsMarketContractContext";
import {
  PromptWarsMarketContractContextControllerProps,
  PromptWarsMarketContractContextType,
  PromptWarsMarketContractValues,
  PromptWarsMarketContractContextContextActions,
  zeroXaddress,
  PromptWarsMarketContractStatus,
  Player,
} from "./PromptWarsMarketContractContext.types";
import { EvmMarketContractStatus } from "providers/evm/contracts/prompt-wars/market.types";

const toPlayer = (p?: { id: string; prompt: string; outputImgUri: string; result: string; balance: bigint }): Player | undefined => {
  if (!p) return undefined;
  return {
    id: p.id as zeroXaddress,
    prompt: p.prompt,
    outputImgUri: p.outputImgUri,
    result: p.result,
    balance: p.balance,
  };
};

const toMarketStatus = (status: EvmMarketContractStatus): PromptWarsMarketContractStatus => {
  const map: Record<EvmMarketContractStatus, PromptWarsMarketContractStatus> = {
    [EvmMarketContractStatus.LOADING]: PromptWarsMarketContractStatus.LOADING,
    [EvmMarketContractStatus.OPEN]: PromptWarsMarketContractStatus.OPEN,
    [EvmMarketContractStatus.REVEALING]: PromptWarsMarketContractStatus.REVEALING,
    [EvmMarketContractStatus.RESOLVING]: PromptWarsMarketContractStatus.RESOLVING,
    [EvmMarketContractStatus.RESOLVED]: PromptWarsMarketContractStatus.RESOLVED,
    [EvmMarketContractStatus.UNRESOLVED]: PromptWarsMarketContractStatus.UNRESOLVED,
    [EvmMarketContractStatus.CLOSED]: PromptWarsMarketContractStatus.CLOSED,
  };
  return map[status];
};

let marketContract: EvmMarketContract;

export const PromptWarsMarketContractContextController = ({
  marketId,
  children,
}: PromptWarsMarketContractContextControllerProps) => {
  const [marketContractValues, setMarketContractValues] = useState<PromptWarsMarketContractValues>();
  const [actions, setActions] = useState<PromptWarsMarketContractContextContextActions>({
    fetchMarketContractValues: {
      isLoading: false,
    },
    ftTransferCall: {
      success: false,
      isLoading: false,
    },
    create: {
      isLoading: false,
    },
  });

  const routes = useRoutes();
  const router = useRouter();
  const toast = useToastContext();
  const { isConnected, address } = useAccount();

  const assertWalletConnection = () => {
    if (!isConnected) {
      toast.trigger({
        variant: "info",
        withTimeout: true,
        title: "Wallet is not connected",
        children: <Typography.Text>Check your internet connection, your balance and try again.</Typography.Text>,
      });

      throw new Error("ERR_PROMPT_MARKET_CONTRACT_INVALID_WALLET_CONNECTION");
    }
  };

  const getPlayer = async (playerId?: zeroXaddress): Promise<Player | undefined> => {
    if (!playerId || !marketContract) return undefined;
    const player = await marketContract.getPlayer(playerId);
    return toPlayer(player);
  };

  const fetchMarketContractValues = useCallback(async () => {
    setActions((prev) => ({
      ...prev,
      fetchMarketContractValues: {
        isLoading: true,
      },
    }));

    try {
      const values = await marketContract.hydrateValues(address);

      const mappedValues: PromptWarsMarketContractValues = {
        market: {
          imageUri: values.market.imageUri,
          startsAt: values.market.startsAt,
          endsAt: values.market.endsAt,
        },
        resolution: values.resolution,
        fees: values.fees,
        management: values.management,
        collateralToken: values.collateralToken,
        isResolved: values.isResolved,
        isRevealWindowExpired: values.isRevealWindowExpired,
        isResolutionWindowExpired: values.isResolutionWindowExpired,
        isExpiredUnresolved: values.isExpiredUnresolved,
        isBeforeMarketEnds: values.isBeforeMarketEnds,
        playersCount: values.playersCount,
        currentPlayer: toPlayer(values.currentPlayer),
        status: toMarketStatus(values.status),
      };

      setMarketContractValues(mappedValues);
    } catch (error) {
      console.log(error);

      toast.trigger({
        variant: "error",
        withTimeout: true,
        title: "Failed to fetch market data",
        children: <Typography.Text>Try refreshing the page, or check your internet connection.</Typography.Text>,
      });
    }

    setActions((prev) => ({
      ...prev,
      fetchMarketContractValues: {
        isLoading: false,
      },
    }));
  }, [address]);

  useEffect(() => {
    const init = async () => {
      try {
        const provider = new ethers.JsonRpcProvider(
          process.env.NEXT_PUBLIC_RPC_URL || "https://eth-sepolia.g.alchemy.com/v2/demo"
        );

        const signer = isConnected ? (window as any).ethereum : undefined;
        const ethersProvider = signer ? new ethers.BrowserProvider(signer) : provider;
        const ethersSigner = signer ? await (ethersProvider as ethers.BrowserProvider).getSigner() : undefined;

        marketContract = ethersSigner
          ? await EvmMarketContract.loadFromWalletConnection(ethersSigner, marketId)
          : await EvmMarketContract.loadFromGuestConnection(provider, marketId);

        fetchMarketContractValues();
      } catch (error) {
        console.error("Failed to initialize EVM market contract:", error);
      }
    };

    init();
  }, [marketId, isConnected]);

  const sell = async () => {
    try {
      assertWalletConnection();

      await marketContract.sell();

      toast.trigger({
        variant: "confirmation",
        withTimeout: false,
        title: "Success",
        children: <Typography.Text>Check your new wallet balance.</Typography.Text>,
      });

      fetchMarketContractValues();
    } catch {
      toast.trigger({
        variant: "error",
        withTimeout: true,
        title: "Failed to call sell method",
        children: (
          <Typography.Text>Check your internet connection, your wallet connection and try again.</Typography.Text>
        ),
      });
    }
  };

  const ftTransferCall = async (prompt: string) => {
    if (!marketContractValues) {
      return;
    }

    try {
      assertWalletConnection();

      setActions((prev) => ({
        ...prev,
        ftTransferCall: {
          ...prev.ftTransferCall,
          isLoading: true,
        },
      }));

      const amount = marketContractValues.fees.price.toString();

      await marketContract.register(prompt);

      setActions((prev) => ({
        ...prev,
        ftTransferCall: {
          isLoading: false,
          success: true,
        },
      }));

      toast.trigger({
        variant: "confirmation",
        withTimeout: true,
        title: "Your prompt was successfully submitted",
        children: <Typography.Text>{`Transferred USDT ${amount} to ${marketId}`}</Typography.Text>,
      });

      fetchMarketContractValues();
    } catch {
      toast.trigger({
        variant: "error",
        title: "Failed to make transfer call",
        children: <Typography.Text>Check your internet connection, connect your wallet and try again.</Typography.Text>,
      });

      setActions((prev) => ({
        ...prev,
        ftTransferCall: {
          isLoading: false,
          success: false,
        },
      }));
    }
  };

  const create = async () => {
    setActions((prev) => ({
      ...prev,
      create: {
        isLoading: true,
      },
    }));

    try {
      const response = await fetch(routes.api.promptWars.create());

      if (!response.ok) {
        throw new Error("ERR_USE_PROMPT_WARS_MARKET_CONTRACT_CREATE_FAILED");
      }

      router.push(routes.dashboard.promptWars.home());
    } catch (error) {
      console.log(error);

      toast.trigger({
        variant: "error",
        withTimeout: false,
        title: "Failed to create a new market",
        children: <Typography.Text>The server must have run out of funds. Please try again later.</Typography.Text>,
      });
    }

    setActions((prev) => ({
      ...prev,
      create: {
        isLoading: false,
      },
    }));
  };

  const props: PromptWarsMarketContractContextType = {
    deploy: async () => { throw new Error("Not implemented for EVM"); },
    connect: async () => { throw new Error("Not implemented for EVM"); },
    fetchMarketContractValues,
    sell,
    ftTransferCall,
    actions,
    marketId,
    marketContractValues,
    create,
    getPlayer,
  };

  return <PromptWarsMarketContractContext.Provider value={props}>{children}</PromptWarsMarketContractContext.Provider>;
};