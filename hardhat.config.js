require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

const deployerKey = process.env.DEPLOYER_PRIVATE_KEY || "";
if (deployerKey && !/^0x[0-9a-fA-F]{64}$/.test(deployerKey)) {
  throw new Error("DEPLOYER_PRIVATE_KEY must be a 32-byte hex private key");
}

module.exports = {
  solidity: {
    version: "0.8.24",
    settings: { evmVersion: "istanbul", optimizer: { enabled: true, runs: 200 } }
  },
  networks: {
    kub: {
      url: process.env.KUB_RPC_URL || "https://rpc.bitkubchain.io",
      chainId: 96,
      accounts: deployerKey ? [deployerKey] : [],
      gasPrice: "auto"
    }
  }
};
