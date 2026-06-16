import { useContext } from "react";

import { EvmMarketContractContext } from "./EvmMarketContractContext";

export const useEvmMarketContractContext = () => {
  const context = useContext(EvmMarketContractContext);

  if (context === undefined) {
    throw new Error("useEvmMarketContractContext must be used within an EvmMarketContractContextController");
  }

  return context;
};
