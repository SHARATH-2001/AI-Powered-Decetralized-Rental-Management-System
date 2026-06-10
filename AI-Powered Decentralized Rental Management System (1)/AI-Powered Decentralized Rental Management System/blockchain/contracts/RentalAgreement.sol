// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title RentalAgreement
 * @notice Smart contract for managing rental agreements on Ethereum.
 *
 * Flow:
 *  1. Landlord deploys the contract with tenant address, rent, and duration.
 *  2. Tenant calls payRent() to pay each month's rent.
 *  3. Either party can terminate (with enforced rules).
 *
 * Security:
 *  - Only the designated tenant can pay rent.
 *  - Only the landlord can terminate the agreement.
 *  - Reentrancy protection via state-change-before-transfer pattern.
 */
contract RentalAgreement {
    // ─── State Variables ───────────────────────────────────────────────────

    address payable public landlord;     // Landlord's Ethereum address
    address public tenant;               // Tenant's Ethereum address
    uint256 public rentAmount;           // Monthly rent in wei
    uint256 public durationMonths;       // Total duration in months
    uint256 public monthsPaid;           // Number of months paid so far
    uint256 public startTime;            // Unix timestamp of agreement creation
    bool public isActive;                // Agreement active flag
    bool public isTerminated;            // Agreement terminated flag

    // ─── Events ───────────────────────────────────────────────────────────

    event AgreementCreated(
        address indexed landlord,
        address indexed tenant,
        uint256 rentAmount,
        uint256 durationMonths,
        uint256 startTime
    );

    event RentPaid(
        address indexed tenant,
        uint256 amount,
        uint256 monthNumber,
        uint256 timestamp
    );

    event AgreementTerminated(
        address indexed terminatedBy,
        uint256 timestamp,
        string reason
    );

    event RefundIssued(
        address indexed to,
        uint256 amount
    );

    // ─── Modifiers ────────────────────────────────────────────────────────

    modifier onlyLandlord() {
        require(msg.sender == landlord, "Only the landlord can call this");
        _;
    }

    modifier onlyTenant() {
        require(msg.sender == tenant, "Only the tenant can call this");
        _;
    }

    modifier agreementActive() {
        require(isActive && !isTerminated, "Agreement is not active");
        _;
    }

    // ─── Constructor ──────────────────────────────────────────────────────

    /**
     * @dev Deploy by landlord with tenant details.
     * @param _tenant       Ethereum address of the approved tenant.
     * @param _rentAmount   Monthly rent in wei.
     * @param _durationMonths  Total lease duration in months.
     */
    constructor(
        address _tenant,
        uint256 _rentAmount,
        uint256 _durationMonths
    ) {
        require(_tenant != address(0), "Invalid tenant address");
        require(_rentAmount > 0, "Rent must be greater than zero");
        require(_durationMonths > 0, "Duration must be at least 1 month");

        landlord = payable(msg.sender);
        tenant = _tenant;
        rentAmount = _rentAmount;
        durationMonths = _durationMonths;
        monthsPaid = 0;
        startTime = block.timestamp;
        isActive = true;
        isTerminated = false;

        emit AgreementCreated(landlord, tenant, rentAmount, durationMonths, startTime);
    }

    // ─── Core Functions ───────────────────────────────────────────────────

    /**
     * @notice Tenant pays monthly rent.
     * @dev Exact rent amount must be sent. Excess is refunded automatically.
     */
    function payRent() external payable onlyTenant agreementActive {
        require(monthsPaid < durationMonths, "All rent has been paid — lease complete");
        require(msg.value >= rentAmount, "Insufficient rent amount sent");

        // Update state BEFORE transfer (reentrancy protection)
        monthsPaid += 1;
        uint256 month = monthsPaid;

        // Transfer exact rent to landlord
        landlord.transfer(rentAmount);

        // Refund any overpayment back to tenant
        uint256 overpaid = msg.value - rentAmount;
        if (overpaid > 0) {
            payable(msg.sender).transfer(overpaid);
            emit RefundIssued(msg.sender, overpaid);
        }

        emit RentPaid(tenant, rentAmount, month, block.timestamp);

        // Auto-complete agreement when all months are paid
        if (monthsPaid == durationMonths) {
            isActive = false;
            emit AgreementTerminated(landlord, block.timestamp, "Lease completed successfully");
        }
    }

    /**
     * @notice Landlord terminates the agreement early.
     * @param reason Human-readable reason for termination.
     */
    function terminateAgreement(string calldata reason) external onlyLandlord agreementActive {
        isActive = false;
        isTerminated = true;

        emit AgreementTerminated(msg.sender, block.timestamp, reason);
    }

    /**
     * @notice Returns agreement summary details.
     */
    function getAgreementDetails() external view returns (
        address _landlord,
        address _tenant,
        uint256 _rentAmount,
        uint256 _durationMonths,
        uint256 _monthsPaid,
        bool _isActive,
        bool _isTerminated,
        uint256 _startTime
    ) {
        return (
            landlord,
            tenant,
            rentAmount,
            durationMonths,
            monthsPaid,
            isActive,
            isTerminated,
            startTime
        );
    }

    /**
     * @notice Returns how many months remain unpaid.
     */
    function remainingMonths() external view returns (uint256) {
        return durationMonths - monthsPaid;
    }

    /**
     * @notice Returns total rent due for full lease period.
     */
    function totalRentDue() external view returns (uint256) {
        return rentAmount * durationMonths;
    }

    /**
     * @notice Emergency: landlord can withdraw any ETH stuck in contract.
     */
    function withdrawStuckFunds() external onlyLandlord {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        landlord.transfer(balance);
    }

    // Allow contract to receive ETH
    receive() external payable {}
}
