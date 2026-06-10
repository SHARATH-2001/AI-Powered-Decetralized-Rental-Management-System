/**
 * deploy.js — Hardhat deployment script for RentalAgreement contract.
 *
 * Usage:
 *   npx hardhat run scripts/deploy.js --network localhost
 *
 * The script deploys a demo agreement. In production, the frontend
 * deploys per-rental contracts dynamically via ethers.js.
 */

const { ethers } = require("hardhat");

async function main() {
  const [deployer, tenant] = await ethers.getSigners();

  console.log("═══════════════════════════════════════════════");
  console.log("  ResiRent — RentalAgreement Deployment");
  console.log("═══════════════════════════════════════════════");
  console.log(`Deployer (Landlord): ${deployer.address}`);
  console.log(`Tenant:              ${tenant.address}`);
  console.log(`Network:             ${(await ethers.provider.getNetwork()).name}`);

  // Demo parameters
  const rentAmount = ethers.parseEther("0.01");  // 0.01 ETH per month
  const durationMonths = 12;

  console.log(`\nDeploying RentalAgreement...`);
  console.log(`  Rent:     ${ethers.formatEther(rentAmount)} ETH/month`);
  console.log(`  Duration: ${durationMonths} months`);

  // Deploy the contract
  const RentalAgreement = await ethers.getContractFactory("RentalAgreement");
  const contract = await RentalAgreement.deploy(
    tenant.address,
    rentAmount,
    durationMonths
  );

  await contract.waitForDeployment();

  const address = await contract.getAddress();
  console.log(`\n✅ Contract deployed at: ${address}`);
  console.log(`\nAdd this to your frontend .env:`);
  console.log(`  VITE_CONTRACT_ADDRESS=${address}`);

  // Verify initial state
  const details = await contract.getAgreementDetails();
  console.log("\nAgreement Details:");
  console.log(`  Landlord:  ${details[0]}`);
  console.log(`  Tenant:    ${details[1]}`);
  console.log(`  Rent:      ${ethers.formatEther(details[2])} ETH`);
  console.log(`  Duration:  ${details[3]} months`);
  console.log(`  Active:    ${details[5]}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("Deployment failed:", error);
    process.exit(1);
  });
