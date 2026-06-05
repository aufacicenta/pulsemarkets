export const MARKET_ABI = [
  "function get_amount_mintable(uint256 amount) view returns (uint256 amountMintable, uint256 fee)",
  "function get_block_timestamp() view returns (uint256)",
  "function get_collateral_token_data() view returns (tuple(address id,uint256 balance,uint256 decimals,uint256 feeBalance))",
  "function get_fees_data() view returns (tuple(uint256 price,uint256 feeRatio,uint256 claimedAt))",
  "function get_management_data() view returns (tuple(string daoAccountId,string marketCreatorAccountId,uint256 selfDestructWindow,uint256 buySellThreshold))",
  "function get_market_data() view returns (tuple(string imageUri,uint256 startsAt,uint256 endsAt))",
  "function get_player(address playerId) view returns (tuple(address id,string prompt,string outputImgUri,string result,uint256 balance))",
  "function get_players_count() view returns (uint256)",
  "function get_resolution_data() view returns (tuple(uint256 window,uint256 revealWindow,uint256 resolvedAt,address playerId))",
  "function owner() view returns (address)",
  "function register(string prompt)",
  "function resolve(address playerId)",
  "function reveal(address playerId,string result,string outputImgUri)",
  "function sell() returns (uint256)",
  "event RegisterPlayer(uint256 amount,address outcomeId,uint256 supply,uint256 fee,uint256 collateralTokenBalance,uint256 collateralTokenFeeBalance)",
  "event RevealPlayerResult(address playerId,string result,string outputImgUri)",
  "event ResolutionSuccess(address playerId,string result,string outputImgUri)",
  "event InternalSellUnresolved(address payee,uint256 amount)",
  "event InternalSellResolved(address payee,uint256 amount)",
] as const;

export const ERC20_ABI = [
  "function allowance(address owner,address spender) view returns (uint256)",
  "function approve(address spender,uint256 amount) returns (bool)",
] as const;
