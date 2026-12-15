const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("SellMeGame", function () {
  async function deploy() {
    const [owner, alice, bob] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("SellMeGame");
    const game = await Factory.deploy();
    await game.waitForDeployment();
    return { game, owner, alice, bob };
  }

  it("records a sale and updates player statistics", async function () {
    const { game, alice } = await deploy();
    const saleId = ethers.hexlify(ethers.randomBytes(32));
    await expect(game.connect(alice).recordSale(saleId, 0, 2, 750000n, 500000n))
      .to.emit(game, "SaleRecorded");
    expect(await game.totalSales()).to.equal(1n);
    expect(await game.playerSaleCount(alice.address)).to.equal(1n);
    expect(await game.playerTotalProfit(alice.address)).to.equal(500000n);
    expect(await game.recordedSale(alice.address, saleId)).to.equal(true);
  });

  it("rejects a duplicate sale ID from the same player", async function () {
    const { game, alice } = await deploy();
    const saleId = ethers.hexlify(ethers.randomBytes(32));
    await game.connect(alice).recordSale(saleId, 1, 0, 600000n, 350000n);
    await expect(game.connect(alice).recordSale(saleId, 1, 0, 600000n, 350000n))
      .to.be.revertedWithCustomError(game, "DuplicateSale");
  });

  it("allows different players to use the same sale ID", async function () {
    const { game, alice, bob } = await deploy();
    const saleId = ethers.hexlify(ethers.randomBytes(32));
    await game.connect(alice).recordSale(saleId, 0, 0, 500000n, 250000n);
    await game.connect(bob).recordSale(saleId, 2, 3, 700000n, 450000n);
    expect(await game.totalSales()).to.equal(2n);
  });

  it("rejects invalid product/customer IDs and impossible amounts", async function () {
    const { game, alice } = await deploy();
    const id = ethers.hexlify(ethers.randomBytes(32));
    await expect(game.connect(alice).recordSale(id, 32, 0, 500000n, 250000n))
      .to.be.revertedWithCustomError(game, "InvalidSale");
    await expect(game.connect(alice).recordSale(id, 0, 4, 500000n, 250000n))
      .to.be.revertedWithCustomError(game, "InvalidSale");
    await expect(game.connect(alice).recordSale(id, 0, 0, 500000n, 0n))
      .to.be.revertedWithCustomError(game, "InvalidSale");
    await expect(game.connect(alice).recordSale(id, 0, 0, 500000n, 500001n))
      .to.be.revertedWithCustomError(game, "InvalidSale");
  });

  it("exposes every active player in the leaderboard", async function () {
    const { game, alice, bob } = await deploy();
    const first = ethers.hexlify(ethers.randomBytes(32));
    const second = ethers.hexlify(ethers.randomBytes(32));
    await game.connect(alice).recordSale(first, 0, 0, 600000n, 350000n);
    await game.connect(bob).recordSale(second, 1, 1, 900000n, 650000n);
    const [wallets, counts, profits] = await game.getLeaderboard();
    expect(wallets).to.deep.equal([alice.address, bob.address]);
    expect(counts).to.deep.equal([1n, 1n]);
    expect(profits).to.deep.equal([350000n, 650000n]);
  });

  it("returns paginated sale history", async function () {
    const { game, alice } = await deploy();
    for (let i = 0; i < 3; i++) {
      const id = ethers.hexlify(ethers.randomBytes(32));
      await game.connect(alice).recordSale(id, i, i, 500000n + BigInt(i), 250000n);
    }
    const page = await game.getPlayerSales(alice.address, 1, 1);
    expect(page).to.have.length(1);
    expect(page[0].productId).to.equal(1n);
  });
});
