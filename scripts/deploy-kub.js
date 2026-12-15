const hre = require("hardhat");

async function main() {
  if (hre.network.name !== "kub") {
    throw new Error("Refusing deployment: use --network kub explicitly");
  }
  const [deployer] = await hre.ethers.getSigners();
  if (!deployer) throw new Error("Missing DEPLOYER_PRIVATE_KEY");
  const balance = await hre.ethers.provider.getBalance(deployer.address);
  console.log("Network:", (await hre.ethers.provider.getNetwork()).chainId.toString());
  console.log("Deployer:", deployer.address);
  console.log("KUB balance:", hre.ethers.formatEther(balance));

  const Factory = await hre.ethers.getContractFactory("SellMeGame");
  const contract = await Factory.deploy({ type: 0 });
  await contract.waitForDeployment();
  console.log("SellMeGame:", await contract.getAddress());
  console.log("Deployment tx:", contract.deploymentTransaction().hash);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
