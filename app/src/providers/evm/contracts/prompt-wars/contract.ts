import { ethers } from "ethers";
import { Market, Market__factory } from "./Market";
import {
  EvmMarketContractValues,
  EvmMarketContractStatus,
  EvmPlayer,
} from "./market.types";

export class EvmMarketContract {
  private contract: Market;

  constructor(contract: Market) {
    this.contract = contract;
  }

  static async loadFromGuestConnection(
    provider: ethers.Provider,
    address: string,
  ): Promise<EvmMarketContract> {
    const contract = Market__factory.connect(address, provider);
    return new EvmMarketContract(contract);
  }

  static async loadFromWalletConnection(
    signer: ethers.Signer,
    address: string,
  ): Promise<EvmMarketContract> {
    const contract = Market__factory.connect(address, signer);
    return new EvmMarketContract(contract);
  }

  async getMarketData() {
    const result = await this.contract.get_market_data();
    return {
      imageUri: result.imageUri,
      startsAt: Number(result.startsAt),
      endsAt: Number(result.endsAt),
    };
  }

  async getResolutionData() {
    return this.contract.get_resolution_data();
  }

  async getFeesData() {
    return this.contract.get_fees_data();
  }

  async getManagementData() {
    return this.contract.get_management_data();
  }

  async getCollateralTokenData() {
    return this.contract.get_collateral_token_data();
  }

  async getPlayer(playerId: string): Promise<EvmPlayer | undefined> {
    try {
      const player = await this.contract.get_player(playerId);
      if (player.id === ethers.ZeroAddress) return undefined;
      return {
        id: player.id,
        prompt: player.prompt,
        outputImgUri: player.outputImgUri,
        result: player.result,
        balance: player.balance,
      };
    } catch {
      return undefined;
    }
  }

  async getPlayersCount(): Promise<number> {
    const count = await this.contract.get_players_count();
    return Number(count);
  }

  async isResolved(): Promise<boolean> {
    return this.contract.is_resolved();
  }

  async isRevealWindowExpired(): Promise<boolean> {
    return this.contract.is_reveal_window_expired();
  }

  async isResolutionWindowExpired(): Promise<boolean> {
    return this.contract.is_resolution_window_expired();
  }

  async isExpiredUnresolved(): Promise<boolean> {
    return this.contract.is_expired_unresolved();
  }

  async isBeforeMarketEnds(): Promise<boolean> {
    return this.contract.is_before_market_ends();
  }

  async playerExists(playerId: string): Promise<boolean> {
    return this.contract.player_exists(playerId);
  }

  async register(prompt: string) {
    const tx = await this.contract.register(prompt);
    await tx.wait();
  }

  async sell() {
    const tx = await this.contract.sell();
    await tx.wait();
  }

  async reveal(playerId: string, result: string, outputImgUri: string) {
    const tx = await this.contract.reveal(playerId, result, outputImgUri);
    await tx.wait();
  }

  async resolve(playerId: string) {
    const tx = await this.contract.resolve(playerId);
    await tx.wait();
  }

  private static getStatus(
    values: Omit<EvmMarketContractValues, "status">,
  ): EvmMarketContractStatus {
    if (values.isBeforeMarketEnds) return EvmMarketContractStatus.OPEN;
    if (values.isResolved) return EvmMarketContractStatus.RESOLVED;
    if (!values.isRevealWindowExpired)
      return EvmMarketContractStatus.REVEALING;
    if (!values.isResolutionWindowExpired)
      return EvmMarketContractStatus.RESOLVING;
    if (values.isExpiredUnresolved)
      return EvmMarketContractStatus.UNRESOLVED;
    return EvmMarketContractStatus.CLOSED;
  }

  async hydrateValues(
    currentPlayerAddress?: string,
  ): Promise<EvmMarketContractValues> {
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
      this.getMarketData(),
      this.getResolutionData(),
      this.getFeesData(),
      this.getManagementData(),
      this.getCollateralTokenData(),
      this.isResolved(),
      this.isRevealWindowExpired(),
      this.isResolutionWindowExpired(),
      this.isExpiredUnresolved(),
      this.isBeforeMarketEnds(),
      this.getPlayersCount(),
      currentPlayerAddress
        ? this.getPlayer(currentPlayerAddress)
        : Promise.resolve(undefined),
    ]);

    const values = {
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

    return { ...values, status: EvmMarketContract.getStatus(values) };
  }
}