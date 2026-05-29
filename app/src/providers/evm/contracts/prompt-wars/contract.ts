import { readContract, waitForTransaction, writeContract } from "@wagmi/core";
import { Address } from "wagmi";

import { Market, Market__factory } from "providers/evm/contracts/prompt-wars";

const ERC20_ABI = [
  {
    name: "allowance",
    type: "function",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    name: "approve",
    type: "function",
    stateMutability: "nonpayable",
    inputs: [
      { name: "spender", type: "address" },
      { name: "amount", type: "uint256" },
    ],
    outputs: [{ name: "", type: "bool" }],
  },
] as const;

type RegisterWithAllowanceArgs = {
  owner: Address;
  collateralTokenAddress: Address;
  prompt: string;
  price: bigint;
};

export class EvmPromptWarsMarketContract {
  contractAddress: Address;

  constructor(contractAddress: Address) {
    this.contractAddress = contractAddress;
  }

  static async loadFromGuestConnection(contractAddress: Address) {
    return new EvmPromptWarsMarketContract(contractAddress);
  }

  static async loadFromWalletConnection(contractAddress: Address) {
    return new EvmPromptWarsMarketContract(contractAddress);
  }

  async get_market_data() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_market_data",
    }) as Promise<Market.MarketDataStructOutput>;
  }

  async get_resolution_data() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_resolution_data",
    }) as Promise<Market.ResolutionStructOutput>;
  }

  async get_fees_data() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_fees_data",
    }) as Promise<Market.FeesStructOutput>;
  }

  async get_management_data() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_management_data",
    }) as Promise<Market.ManagementStructOutput>;
  }

  async get_collateral_token_data() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_collateral_token_data",
    }) as Promise<Market.CollateralTokenStructOutput>;
  }

  async get_player(playerId: Address) {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_player",
      args: [playerId],
    }) as Promise<Market.PlayerStructOutput>;
  }

  async get_players_count() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "get_players_count",
    }) as Promise<bigint>;
  }

  async is_resolved() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "is_resolved",
    }) as Promise<boolean>;
  }

  async is_reveal_window_expired() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "is_reveal_window_expired",
    }) as Promise<boolean>;
  }

  async is_resolution_window_expired() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "is_resolution_window_expired",
    }) as Promise<boolean>;
  }

  async is_expired_unresolved() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "is_expired_unresolved",
    }) as Promise<boolean>;
  }

  async is_before_market_ends() {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "is_before_market_ends",
    }) as Promise<boolean>;
  }

  async player_exists(playerId: Address) {
    return readContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "player_exists",
      args: [playerId],
    }) as Promise<boolean>;
  }

  async hydrateValues(playerId?: Address) {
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
      this.get_market_data(),
      this.get_resolution_data(),
      this.get_fees_data(),
      this.get_management_data(),
      this.get_collateral_token_data(),
      this.is_resolved(),
      this.is_reveal_window_expired(),
      this.is_resolution_window_expired(),
      this.is_expired_unresolved(),
      this.is_before_market_ends(),
      this.get_players_count(),
      playerId ? this.get_player(playerId) : Promise.resolve(undefined),
    ]);

    return {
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
    };
  }

  async allowance(owner: Address, collateralTokenAddress: Address) {
    return readContract({
      address: collateralTokenAddress,
      abi: ERC20_ABI,
      functionName: "allowance",
      args: [owner, this.contractAddress],
    }) as Promise<bigint>;
  }

  async approve(collateralTokenAddress: Address, amount: bigint) {
    const { hash } = await writeContract({
      address: collateralTokenAddress,
      abi: ERC20_ABI,
      functionName: "approve",
      args: [this.contractAddress, amount],
    });

    return waitForTransaction({ hash });
  }

  async register(prompt: string) {
    const { hash } = await writeContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "register",
      args: [prompt],
    });

    return waitForTransaction({ hash });
  }

  async registerWithAllowance({ owner, collateralTokenAddress, prompt, price }: RegisterWithAllowanceArgs) {
    const currentAllowance = await this.allowance(owner, collateralTokenAddress);

    if (currentAllowance < price) {
      await this.approve(collateralTokenAddress, price);
    }

    return this.register(prompt);
  }

  async sell() {
    const { hash } = await writeContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "sell",
    });

    return waitForTransaction({ hash });
  }

  async reveal(playerId: Address, result: string, outputImgUri: string) {
    const { hash } = await writeContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "reveal",
      args: [playerId, result, outputImgUri],
    });

    return waitForTransaction({ hash });
  }

  async resolve(playerId: Address) {
    const { hash } = await writeContract({
      address: this.contractAddress,
      abi: Market__factory.abi,
      functionName: "resolve",
      args: [playerId],
    });

    return waitForTransaction({ hash });
  }
}
