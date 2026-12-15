// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

/**
 * SELL ME IF YOU CAN — KUB Chain MVP
 * Records game sale results. No tokens, custody, swaps or payments.
 * Configure compiler evmVersion=istanbul and legacy (type 0) transactions.
 */
contract SellMeGame {
    struct Sale {
        address player;
        uint8 productId;
        uint8 customerId;
        uint128 salePrice;
        uint128 profit;
        uint64 timestamp;
    }

    address public immutable owner;
    uint256 public totalSales;
    mapping(address => uint256) public playerSaleCount;
    mapping(address => uint256) public playerTotalProfit;
    mapping(address => mapping(bytes32 => bool)) public recordedSale;
    mapping(address => Sale[]) private playerSales;
    address[] private activePlayers;
    mapping(address => bool) public hasPlayer;

    event SaleRecorded(
        address indexed player,
        bytes32 indexed saleId,
        uint8 productId,
        uint8 customerId,
        uint256 salePrice,
        uint256 profit,
        uint256 timestamp
    );

    error Unauthorized();
    error InvalidSale();
    error DuplicateSale();

    constructor() {
        owner = msg.sender;
    }

    /**
     * saleId must be a unique client-generated ID per completed game deal.
     * productId/customerId are small catalog IDs, not arbitrary text.
     * Prices use integer in-game CR units and never represent KUB or token value.
     */
    function recordSale(
        bytes32 saleId,
        uint8 productId,
        uint8 customerId,
        uint128 salePrice,
        uint128 profit
    ) external {
        if (saleId == bytes32(0) || salePrice == 0 || profit == 0 || profit > salePrice) {
            revert InvalidSale();
        }
        if (productId > 31 || customerId > 3) revert InvalidSale();
        if (recordedSale[msg.sender][saleId]) revert DuplicateSale();

        recordedSale[msg.sender][saleId] = true;
        if (!hasPlayer[msg.sender]) {
            hasPlayer[msg.sender] = true;
            activePlayers.push(msg.sender);
        }
        playerSaleCount[msg.sender] += 1;
        playerTotalProfit[msg.sender] += profit;
        totalSales += 1;

        playerSales[msg.sender].push(Sale({
            player: msg.sender,
            productId: productId,
            customerId: customerId,
            salePrice: salePrice,
            profit: profit,
            timestamp: uint64(block.timestamp)
        }));

        emit SaleRecorded(
            msg.sender,
            saleId,
            productId,
            customerId,
            salePrice,
            profit,
            block.timestamp
        );
    }

    function getPlayerStats(address player)
        external
        view
        returns (uint256 saleCount, uint256 totalProfit)
    {
        return (playerSaleCount[player], playerTotalProfit[player]);
    }

    function getLeaderboard()
        external
        view
        returns (address[] memory wallets, uint256[] memory saleCounts, uint256[] memory totalProfits)
    {
        uint256 length = activePlayers.length;
        wallets = new address[](length);
        saleCounts = new uint256[](length);
        totalProfits = new uint256[](length);
        for (uint256 i = 0; i < length; i++) {
            address player = activePlayers[i];
            wallets[i] = player;
            saleCounts[i] = playerSaleCount[player];
            totalProfits[i] = playerTotalProfit[player];
        }
    }

    function getPlayerSales(address player, uint256 offset, uint256 limit)
        external
        view
        returns (Sale[] memory page)
    {
        Sale[] storage all = playerSales[player];
        if (offset >= all.length || limit == 0) return new Sale[](0);
        uint256 end = offset + limit;
        if (end > all.length) end = all.length;
        page = new Sale[](end - offset);
        for (uint256 i = offset; i < end; i++) page[i - offset] = all[i];
    }
}
