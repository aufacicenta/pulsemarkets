import { BrowserProvider, Contract, ContractRunner, JsonRpcProvider, Signer } from "ethers";

import { EvmAddress, EvmMarketContractValues, RegisterArgs } from "./market.types";

const MARKET_ABI = [
  "function starts_at() view returns (uint256)",
  "function ends_at() view returns (uint256)",
  "function price() view returns (uint256)",
  "function collateral_token() view returns (address)",
  "function is_open() view returns (bool)",
  "function is_over() view returns (bool)",
  "function is_resolved() view returns (bool)",
  "function players_count() view returns (uint256)",
  "function winner() view returns (address)",
  "function register(string prompt) external",
  "function reveal(address[] players, string[] results) external",
  "function resolve(address _winner) external",
];

const ERC20_ABI = [
  "function allowance(address owner, address spender) view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)",
];

export class EvmMarketContract {
  private contract: Contract;
  private signerOrProvider: BrowserProvider | Signer | JsonRpcProvider;

  private constructor(address: EvmAddress, signerOrProvider: BrowserProvider | Signer | JsonRpcProvider) {
    this.signerOrProvider = signerOrProvider;
    this.contract = new Contract(address, MARKET_ABI, signerOrProvider as ContractRunner);
  }

  static loadFromProvider(address: EvmAddress, provider: BrowserProvider | JsonRpcProvider): EvmMarketContract {
    return new EvmMarketContract(address, provider);
  }

  static async loadFromSigner(address: EvmAddress, provider: BrowserProvider): Promise<EvmMarketContract> {
    const signer = await provider.getSigner();
    return new EvmMarketContract(address, signer);
  }

  async getMarketContractValues(): Promise<EvmMarketContractValues> {
    const [startsAt, endsAt, price, collateralToken, isOpen, isOver, isResolved, playersCount, winner] =
      await Promise.all([
        this.contract.starts_at(),
        this.contract.ends_at(),
        this.contract.price(),
        this.contract.collateral_token(),
        this.contract.is_open(),
        this.contract.is_over(),
        this.contract.is_resolved(),
        this.contract.players_count(),
        this.contract.winner(),
      ]);

    return {
      startsAt: BigInt(startsAt.toString()),
      endsAt: BigInt(endsAt.toString()),
      price: BigInt(price.toString()),
      collateralToken: collateralToken as EvmAddress,
      isOpen: Boolean(isOpen),
      isOver: Boolean(isOver),
      isResolved: Boolean(isResolved),
      playersCount: BigInt(playersCount.toString()),
      winner: winner as EvmAddress,
    };
  }

  async register(collateralTokenAddress: EvmAddress, args: RegisterArgs): Promise<void> {
    const price = await this.contract.price();
    const marketAddress = await this.contract.getAddress();

    const erc20 = new Contract(collateralTokenAddress, ERC20_ABI, this.signerOrProvider as ContractRunner);
    const approveTx = await erc20.approve(marketAddress, price);
    await approveTx.wait();

    const registerTx = await this.contract.register(args.prompt);
    await registerTx.wait();
  }

  async reveal(players: EvmAddress[], results: string[]): Promise<void> {
    const tx = await this.contract.reveal(players, results);
    await tx.wait();
  }

  async resolve(winner: EvmAddress): Promise<void> {
    const tx = await this.contract.resolve(winner);
    await tx.wait();
  }
}
