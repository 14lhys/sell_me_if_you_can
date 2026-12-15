const hre = require("hardhat");
async function main() {
  const address = process.env.KUB_GAME_CONTRACT;
  if (!address || !hre.ethers.isAddress(address)) throw new Error("Set KUB_GAME_CONTRACT");
  const code = await hre.ethers.provider.getCode(address);
  if (code === "0x") throw new Error("No contract bytecode at address");
  const game = await hre.ethers.getContractAt("SellMeGame", address);
  console.log("Contract:", address);
  console.log("Owner:", await game.owner());
  console.log("Total sales:", (await game.totalSales()).toString());
}
main().catch((error) => { console.error(error); process.exitCode = 1; });
