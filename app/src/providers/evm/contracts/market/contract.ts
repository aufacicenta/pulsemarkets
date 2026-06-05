import { BigNumber, Contract, ContractTransaction, providers, Signer } from "ethers";

import { ERC20_ABI, MARKET_ABI } from "./abi";
import {
  Address,
  AmountMintable,
  CollateralToken,
  EthereumProvider,
  Fees,
  Management,
  MarketContractConnection,
  MarketData,
  Player,
  RegisterArgs,
  RegisterResult,
  Resolution,
} from "./market.types";

declare global {
  interface Window {
    ethereum?: EthereumProvider;
  }
}

type MarketDataTuple = [string, BigNumber, BigNumber] & {
  imageUri: string;
  startsAt: BigNumber;
  endsAt: BigNumber;
};

type FeesTuple = [BigNumber, BigNumber, BigNumber] & {
  price: BigNumber;
  feeRatio: BigNumber;
  claimedAt: BigNumber;
};

type ManagementTuple = [string, string, BigNumber, BigNumber] & {
  daoAccountId: string;
  marketCreatorAccountId: string;
  selfDestructWindow: BigNumber;
  buySellThreshold: BigNumber;
};

type CollateralTokenTuple = [string, BigNumber, BigNumber, BigNumber] & {
  id: string;
  balance: BigNumber;
  decimals: BigNumber;
  feeBalance: BigNumber;
};

type ResolutionTuple = [BigNumber, BigNumber, BigNumber, string] & {
  window: BigNumber;
  revealWindow: BigNumber;
  resolvedAt: BigNumber;
  playerId: string;
};

type PlayerTuple = [string, string, string, string, BigNumber] & {
  id: string;
  prompt: string;
  outputImgUri: string;
  result: string;
  balance: BigNumber;
};

export class EvmMarketContract {
  contract: Contract;

  contractAddress: Address;

  providerOrSigner: MarketContractConnection;

  constructor(contractAddress: Address, providerOrSigner: MarketContractConnection) {
    this.contractAddress = contractAddress;
    this.providerOrSigner = providerOrSigner;
    this.contract = new Contract(contractAddress, MARKET_ABI, providerOrSigner);
  }

  static loadFromProvider(contractAddress: Address, provider: providers.Provider) {
    return new EvmMarketContract(contractAddress, provider);
  }

  static loadFromSigner(contractAddress: Address, signer: Signer) {
    return new EvmMarketContract(contractAddress, signer);
  }

  static loadFromJsonRpc(contractAddress: Address, rpcUrl: string) {
    return new EvmMarketContract(contractAddress, new providers.JsonRpcProvider(rpcUrl));
  }

  static async loadFromBrowserWallet(contractAddress: Address, ethereum = globalThis.window?.ethereum) {
    if (!ethereum) {
      throw new Error("ERR_EVM_MARKET_CONTRACT_BROWSER_WALLET_NOT_FOUND");
    }

    const provider = new providers.Web3Provider(ethereum, "any");
    await provider.send("eth_requestAccounts", []);

    return new EvmMarketContract(contractAddress, provider.getSigner());
  }

  connect(providerOrSigner: MarketContractConnection) {
    return new EvmMarketContract(this.contractAddress, providerOrSigner);
  }

  async getMarketData(): Promise<MarketData> {
    const market = (await this.contract.get_market_data()) as MarketDataTuple;

    return {
      imageUri: market.imageUri,
      startsAt: market.startsAt,
      endsAt: market.endsAt,
    };
  }

  async getResolutionData(): Promise<Resolution> {
    const resolution = (await this.contract.get_resolution_data()) as ResolutionTuple;

    return {
      window: resolution.window,
      revealWindow: resolution.revealWindow,
      resolvedAt: resolution.resolvedAt,
      playerId: resolution.playerId,
    };
  }

  async getFeesData(): Promise<Fees> {
    const fees = (await this.contract.get_fees_data()) as FeesTuple;

    return {
      price: fees.price,
      feeRatio: fees.feeRatio,
      claimedAt: fees.claimedAt,
    };
  }

  async getManagementData(): Promise<Management> {
    const management = (await this.contract.get_management_data()) as ManagementTuple;

    return {
      daoAccountId: management.daoAccountId,
      marketCreatorAccountId: management.marketCreatorAccountId,
      selfDestructWindow: management.selfDestructWindow,
      buySellThreshold: management.buySellThreshold,
    };
  }

  async getCollateralTokenData(): Promise<CollateralToken> {
    const collateralToken = (await this.contract.get_collateral_token_data()) as CollateralTokenTuple;

    return {
      id: collateralToken.id,
      balance: collateralToken.balance,
      decimals: collateralToken.decimals,
      feeBalance: collateralToken.feeBalance,
    };
  }

  async getPlayer(playerId: Address): Promise<Player> {
    const player = (await this.contract.get_player(playerId)) as PlayerTuple;

    return {
      id: player.id,
      prompt: player.prompt,
      outputImgUri: player.outputImgUri,
      result: player.result,
      balance: player.balance,
    };
  }

  async getAmountMintable(amount: BigNumber): Promise<AmountMintable> {
    const [amountMintable, fee] = (await this.contract.get_amount_mintable(amount)) as [BigNumber, BigNumber];

    return { amountMintable, fee };
  }

  getPlayersCount(): Promise<BigNumber> {
    return this.contract.get_players_count();
  }

  getBlockTimestamp(): Promise<BigNumber> {
    return this.contract.get_block_timestamp();
  }

  owner(): Promise<Address> {
    return this.contract.owner();
  }

  async register({ prompt, collateralTokenAddress, amount }: RegisterArgs): Promise<RegisterResult> {
    const signer = this.getSigner();
    const playerId = await signer.getAddress();
    const collateralAddress = collateralTokenAddress || (await this.getCollateralTokenData()).id;
    const entryAmount = amount || (await this.getFeesData()).price;
    const collateralToken = new Contract(collateralAddress, ERC20_ABI, signer);

    const allowance = (await collateralToken.allowance(playerId, this.contractAddress)) as BigNumber;
    let approve: ContractTransaction | undefined;

    if (allowance.lt(entryAmount)) {
      const approveTx = await collateralToken.approve(this.contractAddress, entryAmount);
      await approveTx.wait();
      approve = approveTx;
    }

    const register = await this.contract.connect(signer).register(prompt);

    return { approve, register };
  }

  reveal(playerId: Address, result: string, outputImgUri: string): Promise<ContractTransaction> {
    return this.contract.connect(this.getSigner()).reveal(playerId, result, outputImgUri);
  }

  resolve(playerId: Address): Promise<ContractTransaction> {
    return this.contract.connect(this.getSigner()).resolve(playerId);
  }

  sell(): Promise<ContractTransaction> {
    return this.contract.connect(this.getSigner()).sell();
  }

  private getSigner() {
    if (Signer.isSigner(this.providerOrSigner)) {
      return this.providerOrSigner;
    }

    throw new Error("ERR_EVM_MARKET_CONTRACT_SIGNER_REQUIRED");
  }
}
