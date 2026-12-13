// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

interface ISoulToken is IERC20 {
    function burn(uint256 amount) external;
}

contract SeireiteiArenaPool is Ownable, ReentrancyGuard {
    ISoulToken public immutable soulToken;
    address public gameOperator;

    uint256 public currentSeasonId = 1;
    uint256 public seasonRewardPool;
    uint256 public totalSoulBurned;

    // สัดส่วนการเผาเหรียญ 35% (3500 basis points) / เข้ากองกลาง 65%
    uint256 public constant BURN_BPS = 3500;
    uint256 public constant BPS_DENOMINATOR = 10000;

    mapping(uint256 => mapping(address => uint256)) public claimableSeasonRewards;

    event ArenaFeePaid(address indexed player, uint256 totalPaid, uint256 burned, uint256 addedToPool);
    event SeasonRewardsAllocated(uint256 indexed seasonId, uint256 totalDistributed);
    event RewardClaimed(address indexed player, uint256 indexed seasonId, uint256 amount);

    modifier onlyOperator() {
        require(msg.sender == gameOperator || msg.sender == owner(), "Not authorized");
        _;
    }

    constructor(address _soulToken, address _gameOperator) Ownable(msg.sender) {
        soulToken = ISoulToken(_soulToken);
        gameOperator = _gameOperator;
    }

    // 1. ผู้เล่นจ่ายค่าตั๋ว PvP / ค่าสร้างกิลด์ / ค่ายาโด๊ป -> เผา 35% ทันทีและโอน 65% เข้ากองกลาง
    function payArenaEntry(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(soulToken.transferFrom(msg.sender, address(this), amount), "Transfer failed");

        uint256 burnAmount = (amount * BURN_BPS) / BPS_DENOMINATOR;
        uint256 poolAmount = amount - burnAmount;

        // เผาเหรียญทิ้งถาวรบน Blockchain
        soulToken.burn(burnAmount);

        totalSoulBurned += burnAmount;
        seasonRewardPool += poolAmount;

        emit ArenaFeePaid(msg.sender, amount, burnAmount, poolAmount);
    }

    // 2. สรุปยอดแจกรางวัลประจำสัปดาห์ (Top 200) เมื่อจบซีซั่น
    function finalizeSeasonRewards(
        address[] calldata winners,
        uint256[] calldata amounts
    ) external onlyOperator nonReentrant {
        require(winners.length == amounts.length, "Array length mismatch");

        uint256 totalAllocated = 0;
        for (uint256 i = 0; i < winners.length; i++) {
            claimableSeasonRewards[currentSeasonId][winners[i]] += amounts[i];
            totalAllocated += amounts[i];
        }

        require(totalAllocated <= seasonRewardPool, "Exceeds reward pool");

        seasonRewardPool -= totalAllocated;
        emit SeasonRewardsAllocated(currentSeasonId, totalAllocated);

        currentSeasonId += 1;
    }

    // 3. ผู้เล่นกดเคลมรางวัลประจำซีซั่นของตนเอง
    function claimSeasonReward(uint256 seasonId) external nonReentrant {
        uint256 reward = claimableSeasonRewards[seasonId][msg.sender];
        require(reward > 0, "No reward to claim");

        claimableSeasonRewards[seasonId][msg.sender] = 0;
        require(soulToken.transfer(msg.sender, reward), "Reward transfer failed");

        emit RewardClaimed(msg.sender, seasonId, reward);
    }
}
