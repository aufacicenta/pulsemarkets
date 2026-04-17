import { useContext } from "react";
import { EvmPromptWarsMarketContractContext } from "./EvmPromptWarsMarketContractContext";

export const useEvmPromptWarsMarketContractContext = () =>
  useContext(EvmPromptWarsMarketContractContext);