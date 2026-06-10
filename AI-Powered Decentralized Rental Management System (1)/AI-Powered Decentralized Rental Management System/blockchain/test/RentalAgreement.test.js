const { expect } = require("chai");
const { ethers } = require("hardhat");

/**
 * RentalAgreement.test.js
 * Unit tests for the RentalAgreement smart contract.
 */
describe("RentalAgreement", function () {
  let contract;
  let landlord;
  let tenant;
  let other;

  const RENT_AMOUNT = ethers.parseEther("0.01");
  const DURATION_MONTHS = 3;

  beforeEach(async function () {
    [landlord, tenant, other] = await ethers.getSigners();

    const RentalAgreement = await ethers.getContractFactory("RentalAgreement");
    contract = await RentalAgreement.deploy(
      tenant.address,
      RENT_AMOUNT,
      DURATION_MONTHS
    );
    await contract.waitForDeployment();
  });

  describe("Deployment", function () {
    it("Should set the landlord correctly", async function () {
      expect(await contract.landlord()).to.equal(landlord.address);
    });

    it("Should set the tenant correctly", async function () {
      expect(await contract.tenant()).to.equal(tenant.address);
    });

    it("Should set rent amount correctly", async function () {
      expect(await contract.rentAmount()).to.equal(RENT_AMOUNT);
    });

    it("Should be active on deployment", async function () {
      expect(await contract.isActive()).to.be.true;
    });
  });

  describe("payRent", function () {
    it("Should allow tenant to pay rent", async function () {
      await expect(
        contract.connect(tenant).payRent({ value: RENT_AMOUNT })
      ).to.emit(contract, "RentPaid");

      expect(await contract.monthsPaid()).to.equal(1);
    });

    it("Should reject rent from non-tenant", async function () {
      await expect(
        contract.connect(other).payRent({ value: RENT_AMOUNT })
      ).to.be.revertedWith("Only the tenant can call this");
    });

    it("Should reject insufficient rent", async function () {
      const insufficient = ethers.parseEther("0.005");
      await expect(
        contract.connect(tenant).payRent({ value: insufficient })
      ).to.be.revertedWith("Insufficient rent amount sent");
    });

    it("Should complete agreement after all months paid", async function () {
      for (let i = 0; i < DURATION_MONTHS; i++) {
        await contract.connect(tenant).payRent({ value: RENT_AMOUNT });
      }
      expect(await contract.isActive()).to.be.false;
      expect(await contract.monthsPaid()).to.equal(DURATION_MONTHS);
    });
  });

  describe("terminateAgreement", function () {
    it("Should allow landlord to terminate", async function () {
      await expect(
        contract.connect(landlord).terminateAgreement("Non-payment")
      ).to.emit(contract, "AgreementTerminated");

      expect(await contract.isTerminated()).to.be.true;
      expect(await contract.isActive()).to.be.false;
    });

    it("Should reject termination from non-landlord", async function () {
      await expect(
        contract.connect(tenant).terminateAgreement("test")
      ).to.be.revertedWith("Only the landlord can call this");
    });

    it("Should prevent rent payment after termination", async function () {
      await contract.connect(landlord).terminateAgreement("test");
      await expect(
        contract.connect(tenant).payRent({ value: RENT_AMOUNT })
      ).to.be.revertedWith("Agreement is not active");
    });
  });

  describe("getAgreementDetails", function () {
    it("Should return correct details", async function () {
      const details = await contract.getAgreementDetails();
      expect(details[0]).to.equal(landlord.address);
      expect(details[1]).to.equal(tenant.address);
      expect(details[2]).to.equal(RENT_AMOUNT);
      expect(details[3]).to.equal(BigInt(DURATION_MONTHS));
    });
  });
});
