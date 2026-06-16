import { createContext } from "react";

import { EvmMarketContractContextType } from "./EvmMarketContractContext.types";

export const EvmMarketContractContext = createContext<EvmMarketContractContextType | undefined>(undefined);
