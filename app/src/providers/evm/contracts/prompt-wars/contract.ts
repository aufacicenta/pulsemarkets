import { ContractRunner, ethers } from "ethers";

import currency from "providers/currency";

import { Market } from "./Market";
import { Market__factory } from "./factories/Market__factory";

export enum EvmPromptWarsMarketContractStatus {
  LOADING = "Loading",
  OPEN = "Open",
  REVEALING = "Revealing",
  RESOLVING = "Resolving",
  RESOLVED = "Resolved",
  UNRESOLVED = "Unresolved",
  CLOSED = "Closed",
}

export type EvmPromptWarsMarketContractValues = {
  market: Market.MarketDataStructOutput;
  resolution: Market.ResolutionStructOutput;
  fees: Market.FeesStructOutput;
  management: Market.ManagementStructOutput;
  collateralToken: Market.CollateralTokenStructOutput;
  isResolved: boolean;
  isRevealWindowExpired: boolean;
  isResolutionWindowExpired: boolean;
  isExpiredUnresolved: boolean;
  isBeforeMarketEnds: boolean;
  playersCount: number;
  status: EvmPromptWarsMarketContractStatus;
  currentPlayer?: Market.PlayerStructOutput;
};

const ERC20_ALLOWANCE_APPROVAL_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) returns (bool)",
];

const getBrowserSigner = async () => {
  if (typeof window === "undefined" || !(window as any).ethereum) {
    throw new Error("ERR_EVM_WALLET_PROVIDER_NOT_FOUND");
  }

  const provider = new ethers.BrowserProvider((window as any).ethereum);

  return provider.getSigner();
};

export class EvmPromptWarsMarketContract {
  values: EvmPromptWarsMarketContractValues | undefined;

  contract: Market;

  contractAddress: string;

  constructor(contract: Market, contractAddress: string) {
    this.contract = contract;
    this.contractAddress = contractAddress;
  }

  static connect(contractAddress: string, runner: ContractRunner | null) {
    const contract = Market__factory.connect(contractAddress, runner);

    return new EvmPromptWarsMarketContract(contract, contractAddress);
  }

  static async loadFromGuestConnection(contractAddress: string, runner?: ContractRunner | null) {
    if (runner) {
      return EvmPromptWarsMarketContract.connect(contractAddress, runner);
    }

    if (typeof window !== "undefined" && (window as any).ethereum) {
      const provider = new ethers.BrowserProvider((window as any).ethereum);

      return EvmPromptWarsMarketContract.connect(contractAddress, provider);
    }

    const rpcUrl = process.env.NEXT_PUBLIC_EVM_RPC_URL;

    if (!rpcUrl) {
      throw new Error("ERR_EVM_RPC_URL_NOT_CONFIGURED");
    }

    return EvmPromptWarsMarketContract.connect(contractAddress, new ethers.JsonRpcProvider(rpcUrl));
  }

  static async loadFromWalletConnection(contractAddress: string) {
    const signer = await getBrowserSigner();

    return EvmPromptWarsMarketContract.connect(contractAddress, signer);
  }

  static async deploy(
    runner: ethers.Signer,
    market: Market.MarketDataStruct,
    management: Market.ManagementStruct,
    collateralToken: Market.CollateralTokenStruct,
  ) {
    const contract = await new Market__factory(runner).deploy(market, management, collateralToken);
    const deployment = contract.deploymentTransaction();

    if (deployment) {
      await deployment.wait();
    }

    return contract;
  }

  static getMarketStatus(values?: EvmPromptWarsMarketContractValues): EvmPromptWarsMarketContractStatus {
    if (!values) {
      return EvmPromptWarsMarketContractStatus.LOADING;
    }

    const isOver = !values.isBeforeMarketEnds;

    if (values.isBeforeMarketEnds) {
      return EvmPromptWarsMarketContractStatus.OPEN;
    }

    if (isOver && values.isResolved) {
      return EvmPromptWarsMarketContractStatus.RESOLVED;
    }

    if (isOver && !values.isRevealWindowExpired) {
      return EvmPromptWarsMarketContractStatus.REVEALING;
    }

    if (isOver && !values.isResolutionWindowExpired) {
      return EvmPromptWarsMarketContractStatus.RESOLVING;
    }

    if (isOver && values.isExpiredUnresolved) {
      return EvmPromptWarsMarketContractStatus.UNRESOLVED;
    }

    return EvmPromptWarsMarketContractStatus.CLOSED;
  }

  async getPlayer(playerId?: string) {
    if (!playerId) {
      return undefined;
    }

    try {
      const exists = await this.contract.player_exists(playerId);

      if (!exists) {
        return undefined;
      }

      return this.contract.get_player(playerId);
    } catch (error) {
      console.log(error);
    }

    return undefined;
  }

  async hydrateValues(playerId?: string) {
    const [
      market,
      resolution,
      fees,
      management,
      collateralToken,
      isResolved,
      isRevealWindowExpired,
      isResolutionWindowExpired,
      isExpiredUnresolved,
      isBeforeMarketEnds,
      playersCount,
      currentPlayer,
    ] = await Promise.all([
      this.contract.get_market_data(),
      this.contract.get_resolution_data(),
      this.contract.get_fees_data(),
      this.contract.get_management_data(),
      this.contract.get_collateral_token_data(),
      this.contract.is_resolved(),
      this.contract.is_reveal_window_expired(),
      this.contract.is_resolution_window_expired(),
      this.contract.is_expired_unresolved(),
      this.contract.is_before_market_ends(),
      this.contract.get_players_count(),
      this.getPlayer(playerId),
    ]);

    const values: EvmPromptWarsMarketContractValues = {
      market,
      resolution,
      fees,
      management,
      collateralToken,
      isResolved,
      isRevealWindowExpired,
      isResolutionWindowExpired,
      isExpiredUnresolved,
      isBeforeMarketEnds,
      playersCount: currency.convert.toSafeInt(playersCount),
      currentPlayer,
      status: EvmPromptWarsMarketContractStatus.LOADING,
    };

    this.values = {
      ...values,
      status: EvmPromptWarsMarketContract.getMarketStatus(values),
    };

    return this.values;
  }

  async register(prompt: string) {
    const transaction = await this.contract.register(prompt);

    return transaction.wait();
  }

  async approveCollateralTokenIfNeeded(owner: string, amount: bigint) {
    const runner = this.contract.runner;

    if (!runner) {
      throw new Error("ERR_EVM_MARKET_CONTRACT_WRITER_NOT_AVAILABLE");
    }

    const collateralToken = await this.contract.get_collateral_token_data();
    const token = new ethers.Contract(collateralToken.id, ERC20_ALLOWANCE_APPROVAL_ABI, runner);
    const allowance = (await token.allowance(owner, this.contractAddress)) as bigint;

    if (allowance >= amount) {
      return;
    }

    const approve = await token.approve(this.contractAddress, amount);

    await approve.wait();
  }

  async approveAndRegister(prompt: string, owner: string) {
    const fees = await this.contract.get_fees_data();

    await this.approveCollateralTokenIfNeeded(owner, fees.price);

    return this.register(prompt);
  }

  async sell() {
    const transaction = await this.contract.sell();

    return transaction.wait();
  }

  async reveal(playerId: string, result: string, outputImgUri: string) {
    const transaction = await this.contract.reveal(playerId, result, outputImgUri);

    return transaction.wait();
  }

  async resolve(playerId: string) {
    const transaction = await this.contract.resolve(playerId);

    return transaction.wait();
  }
}
