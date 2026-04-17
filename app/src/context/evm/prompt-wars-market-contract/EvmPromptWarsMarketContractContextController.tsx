import React, { useState, useEffect } from "react";
import { ethers } from "ethers";
import { EvmMarketContract } from "providers/evm/contracts/prompt-wars/contract";
import { EvmMarketContractValues } from "providers/evm/contracts/prompt-wars/market.types";
import { EvmPromptWarsMarketContractContext } from "./EvmPromptWarsMarketContractContext";
import { EvmPromptWarsMarketContractContextActions } from "./EvmPromptWarsMarketContractContext";

type EvmPromptWarsMarketContractContextControllerProps = {
  children: React.ReactNode;
  marketAddress: string;
  rpcUrl: string;
  signer?: ethers.Signer;
};

let marketContract: EvmMarketContract;

export const EvmPromptWarsMarketContractContextController = ({
  children,
  marketAddress,
  rpcUrl,
  signer,
}: EvmPromptWarsMarketContractContextControllerProps) => {
  const [marketContractValues, setMarketContractValues] = useState<EvmMarketContractValues>();
  const [actions, setActions] = useState<EvmPromptWarsMarketContractContextActions>({
    fetchMarketContractValues: {
      isLoading: false,
    },
    register: {
      isLoading: false,
      success: false,
    },
    sell: {
      isLoading: false,
      success: false,
    },
  });

  const fetchMarketContractValues = async () => {
    setActions((prev) => ({
      ...prev,
      fetchMarketContractValues: {
        isLoading: true,
      },
    }));

    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);

      const contract = signer
        ? await EvmMarketContract.loadFromWalletConnection(signer, marketAddress)
        : await EvmMarketContract.loadFromGuestConnection(provider, marketAddress);

      marketContract = contract;

      const values = await contract.hydrateValues(signer ? await signer.getAddress() : undefined);

      setMarketContractValues(values);
    } catch (error) {
      console.error("Failed to fetch EVM market data:", error);
    }

    setActions((prev) => ({
      ...prev,
      fetchMarketContractValues: {
        isLoading: false,
      },
    }));
  };

  useEffect(() => {
    fetchMarketContractValues();
  }, [marketAddress]);

  const registerAction = async (prompt: string) => {
    if (!marketContract || !signer) {
      throw new Error("ERR_EVM_MARKET_CONTRACT_NO_SIGNER");
    }

    setActions((prev) => ({
      ...prev,
      register: {
        ...prev.register,
        isLoading: true,
      },
    }));

    try {
      await marketContract.register(prompt);

      setActions((prev) => ({
        ...prev,
        register: {
          isLoading: false,
          success: true,
        },
      }));

      fetchMarketContractValues();
    } catch (error) {
      console.error("Failed to register:", error);

      setActions((prev) => ({
        ...prev,
        register: {
          isLoading: false,
          success: false,
        },
      }));
    }
  };

  const sellAction = async () => {
    if (!marketContract || !signer) {
      throw new Error("ERR_EVM_MARKET_CONTRACT_NO_SIGNER");
    }

    setActions((prev) => ({
      ...prev,
      sell: {
        ...prev.sell,
        isLoading: true,
      },
    }));

    try {
      await marketContract.sell();

      setActions((prev) => ({
        ...prev,
        sell: {
          isLoading: false,
          success: true,
        },
      }));

      fetchMarketContractValues();
    } catch (error) {
      console.error("Failed to sell:", error);

      setActions((prev) => ({
        ...prev,
        sell: {
          isLoading: false,
          success: false,
        },
      }));
    }
  };

  const props = {
    fetchMarketContractValues,
    marketContractValues,
    register: registerAction,
    sell: sellAction,
    actions,
    marketAddress,
  };

  return (
    <EvmPromptWarsMarketContractContext.Provider value={props}>
      {children}
    </EvmPromptWarsMarketContractContext.Provider>
  );
};