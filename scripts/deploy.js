const hre = require("hardhat");

async function main() {
  const Election = await hre.ethers.getContractFactory("Election");
  const election = await Election.deploy();

  await election.waitForDeployment();

  console.log("Election contract deployed to:", await election.getAddress());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});