/* KUB Wallet dApp bridge: injected EIP-1193 + WalletConnect v2 for KUB Wallet. */
(() => {
  "use strict";
  const cfg = window.SELL_ME_KUB_CONFIG || {};
  const ABI = [
    "function recordSale(bytes32 saleId,uint8 productId,uint8 customerId,uint128 salePrice,uint128 profit)",
    "function getPlayerStats(address player) view returns (uint256 saleCount,uint256 totalProfit)",
    "function getLeaderboard() view returns (address[] wallets,uint256[] saleCounts,uint256[] totalProfits)"
  ];
  let provider = null;
  let browserProvider = null;
  let signer = null;
  let account = "";
  let busy = false;
  let wcProvider = null;

  const $ = (id) => document.getElementById(id);
  const short = (a) => a ? a.slice(0, 6) + "…" + a.slice(-4) : "";
  const make = (tag, attrs, text) => {
    const n = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => n.setAttribute(k, v));
    if (text) n.textContent = text;
    return n;
  };
  const styles = make("style");
  styles.textContent = `
    #kubBar{display:flex;align-items:center;justify-content:flex-end;gap:9px;flex-wrap:wrap;
      padding:8px 14px;margin:0 0 12px;border:1px solid #ddd2f3;border-radius:14px;
      background:linear-gradient(110deg,#fbf7ff,#f0e9ff);font:700 13px system-ui;color:#2b2050}
    #kubBar button,#kubSaveSale{border:0;border-radius:10px;padding:9px 13px;background:#38256f;
      color:#fff;font-weight:800;cursor:pointer;box-shadow:0 3px #21143f}
    #kubBar button:disabled,#kubSaveSale:disabled{opacity:.55;cursor:not-allowed}
    #kubStatus{font-weight:600;color:#594b77}
    #kubSaleStatus{display:block;margin-top:8px;font-size:13px;line-height:1.45}
    #kubSaleStatus a{color:#39227a;font-weight:800}
    @media(max-width:640px){#kubBar{justify-content:space-between}#kubStatus{width:100%}}
  `;
  document.head.append(styles);

  const bar = make("div", { id: "kubBar" });
  const injectedButton = make("button", { type: "button", id: "kubConnectInjected" }, "Connect Browser Wallet");
  const walletConnectButton = make("button", { type: "button", id: "kubConnectWC" }, "Connect KUB Wallet");
  const leaderboardButton = make("button", { type: "button", id: "kubLeaderboard" }, "KUB Leaderboard");
  const status = make("span", { id: "kubStatus", role: "status" }, "KUB Mainnet · Chain ID 96");
  bar.append(walletConnectButton, injectedButton, leaderboardButton, status);
  const header = document.querySelector(".playtop");
  if (header) header.insertAdjacentElement("afterend", bar);

  const end = $("end");
  const saveButton = make("button", { type: "button", id: "kubSaveSale", disabled: "disabled" }, "Save sale on KUB");
  const saleStatus = make("span", { id: "kubSaleStatus", role: "status" });
  if (end) end.append(saveButton, saleStatus);

  function latestSale() {
    return typeof window.__sellMeGetLatestSale === "function" ? window.__sellMeGetLatestSale() : null;
  }

  function findInjectedProvider() {
    return new Promise((resolve, reject) => {
      const announced = [];
      const listener = (event) => { if (event.detail?.provider) announced.push(event.detail); };
      window.addEventListener("eip6963:announceProvider", listener);
      window.dispatchEvent(new Event("eip6963:requestProvider"));
      window.setTimeout(() => {
        window.removeEventListener("eip6963:announceProvider", listener);
        const kubNamed = announced.find((x) => /kub|bitkub/i.test(x.info?.name || ""));
        const chosen = kubNamed || announced[0];
        if (chosen?.provider?.request) return resolve(chosen.provider);
        const injected = window.ethereum;
        const providers = injected && Array.isArray(injected.providers) ? injected.providers : [];
        const compatible = providers.find((p) => p && (p.isBitkub || p.isKUBWallet)) || providers[0] || injected;
        if (compatible && typeof compatible.request === "function") return resolve(compatible);
        reject(new Error("No browser wallet found. Use Connect KUB Wallet to open the WalletConnect QR/deep-link flow."));
      }, 350);
    });
  }

  async function initWalletConnect() {
    if (wcProvider) return wcProvider;
    if (!cfg.walletConnectProjectId) {
      throw new Error("WalletConnect Project ID is missing. Create a dApp project at cloud.walletconnect.com and paste its public Project ID into kub-config.js.");
    }
    status.textContent = "Loading WalletConnect…";
    const { EthereumProvider } = await import("https://esm.sh/@walletconnect/ethereum-provider@2.26.2?bundle");
    wcProvider = await EthereumProvider.init({
      projectId: cfg.walletConnectProjectId,
      optionalChains: [96],
      rpcMap: { 96: cfg.rpcUrl || "https://rpc.bitkubchain.io" },
      showQrModal: true,
      optionalMethods: ["eth_sendTransaction", "personal_sign", "eth_accounts", "eth_requestAccounts", "wallet_switchEthereumChain", "wallet_addEthereumChain"],
      optionalEvents: ["chainChanged", "accountsChanged", "disconnect", "connect"],
      metadata: {
        name: "SELL ME IF YOU CAN",
        description: "AI Arcade selling game on KUB Chain",
        url: window.location.origin,
        icons: []
      }
    });
    return wcProvider;
  }

  async function assertMainnet(p) {
    let chain = await p.request({ method: "eth_chainId" });
    if (Number.parseInt(chain, 16) !== 96) {
      try {
        await p.request({
          method: "wallet_switchEthereumChain",
          params: [{ chainId: cfg.chainIdHex || "0x60" }]
        });
      } catch (error) {
        if (error && error.code === 4902) {
          await p.request({
            method: "wallet_addEthereumChain",
            params: [{
              chainId: "0x60",
              chainName: "KUB Mainnet",
              nativeCurrency: { name: "KUB", symbol: "KUB", decimals: 18 },
              rpcUrls: ["https://rpc.bitkubchain.io"],
              blockExplorerUrls: ["https://www.kubscan.com"]
            }]
          });
        } else throw error;
      }
      chain = await p.request({ method: "eth_chainId" });
    }
    if (Number.parseInt(chain, 16) !== 96) throw new Error("Please select KUB Mainnet (Chain ID 96).");
  }

  async function activateProvider(nextProvider, label) {
    provider = nextProvider;
    await provider.request({ method: "eth_requestAccounts" });
    await assertMainnet(provider);
    browserProvider = new ethers.BrowserProvider(provider, "any");
    signer = await browserProvider.getSigner();
    account = await signer.getAddress();
    provider.on?.("accountsChanged", async (accounts) => {
      account = accounts && accounts[0] ? accounts[0] : "";
      signer = account && browserProvider ? await browserProvider.getSigner() : null;
      refresh();
    });
    provider.on?.("chainChanged", () => {
      account = "";
      signer = null;
      status.textContent = "Network changed. Reconnect to KUB Mainnet.";
      refresh();
    });
    let statsText = "";
    if (cfg.contractAddress) {
      const contract = new ethers.Contract(cfg.contractAddress, ABI, browserProvider);
      const stats = await contract.getPlayerStats(account);
      statsText = " · " + stats[0].toString() + " on-chain sales";
    }
    status.textContent = short(account) + " · " + label + statsText;
    refresh();
  }

  function refresh() {
    walletConnectButton.textContent = account ? short(account) : "Connect KUB Wallet";
    injectedButton.textContent = account ? "Wallet connected" : "Connect Browser Wallet";
    const sale = latestSale();
    saveButton.disabled = !account || !cfg.contractAddress || !sale || !sale.sold || busy;
    leaderboardButton.disabled = !cfg.contractAddress;
    if (!cfg.contractAddress) {
      saleStatus.textContent = "Contract deployment pending. After deployment, set its address in kub-config.js to enable on-chain records.";
    }
    if (!account) status.textContent = "KUB Mainnet · Chain ID 96";
  }

  async function connectInjected() {
    injectedButton.disabled = true;
    status.textContent = "Connecting browser wallet…";
    try {
      if (!window.ethers) throw new Error("ethers.js did not load. Refresh and check internet access.");
      const p = await findInjectedProvider();
      await activateProvider(p, "Browser wallet");
    } catch (error) {
      status.textContent = error?.message || "Wallet connection failed.";
    } finally {
      injectedButton.disabled = false;
    }
  }

  async function connectWalletConnect() {
    walletConnectButton.disabled = true;
    status.textContent = "Starting KUB Wallet connection…";
    try {
      if (!window.ethers) throw new Error("ethers.js did not load. Refresh and check internet access.");
      const p = await initWalletConnect();
      await p.connect();
      await activateProvider(p, "WalletConnect");
    } catch (error) {
      status.textContent = error?.message || "WalletConnect failed.";
    } finally {
      walletConnectButton.disabled = false;
    }
  }

  async function showLeaderboard() {
    if (!cfg.contractAddress) return;
    leaderboardButton.disabled = true;
    leaderboardButton.textContent = "Loading…";
    try {
      const rpc = new ethers.JsonRpcProvider(cfg.rpcUrl || "https://rpc.bitkubchain.io", 96);
      const contract = new ethers.Contract(cfg.contractAddress, ABI, rpc);
      const [wallets, counts, profits] = await contract.getLeaderboard();
      const rows = wallets.map((wallet, i) => ({
        wallet, count: Number(counts[i]), profit: BigInt(profits[i])
      })).sort((a, b) => a.profit === b.profit ? b.count - a.count : (a.profit > b.profit ? -1 : 1)).slice(0, 20);
      const dialog = $("dialog");
      const title = $("title");
      const history = $("history");
      if (dialog && title && history) {
        title.textContent = "KUB Leaderboard · Top 20";
        history.replaceChildren();
        if (!rows.length) history.append(make("p", {}, "No on-chain sales yet."));
        else rows.forEach((row, i) => {
          history.append(make("p", {}, (i + 1) + ". " + short(row.wallet) +
            " · " + row.count + " sales · " + row.profit.toLocaleString("en-US") + " CR profit"));
        });
        dialog.showModal();
      }
    } catch (error) {
      status.textContent = error?.message || "Unable to load KUB leaderboard.";
    } finally {
      leaderboardButton.disabled = !cfg.contractAddress;
      leaderboardButton.textContent = "KUB Leaderboard";
    }
  }

  async function saveSale() {
    if (busy) return;
    if (!account || !signer) return connectWalletConnect();
    if (!cfg.contractAddress) {
      saleStatus.textContent = "Contract deployment pending. Set contractAddress in kub-config.js after deploying SellMeGame.sol.";
      return;
    }
    const sale = latestSale();
    if (!sale || !sale.sold || !sale.saleId || !(Number(sale.profit) > 0)) {
      saleStatus.textContent = "Only a completed profitable sale can be saved.";
      return;
    }
    const storageKey = "sellme-kub-tx-" + account.toLowerCase() + "-" + sale.saleId;
    const existing = localStorage.getItem(storageKey);
    if (existing) {
      saleStatus.replaceChildren(document.createTextNode("This sale is already saved · "));
      saleStatus.append(make("a", { href: cfg.explorerUrl + "/tx/" + existing, target: "_blank", rel: "noopener" }, "View KUB Scan"));
      return;
    }
    busy = true;
    refresh();
    saveButton.textContent = "Approve in wallet…";
    try {
      await assertMainnet(provider);
      const contract = new ethers.Contract(cfg.contractAddress, ABI, signer);
      const gasPrice = BigInt(await provider.request({ method: "eth_gasPrice" }));
      const tx = await contract.recordSale(
        sale.saleId,
        Number(sale.productId || 0),
        Number(sale.customerId || 0),
        BigInt(sale.salePrice),
        BigInt(sale.profit),
        { type: 0, gasPrice }
      );
      saleStatus.textContent = "Transaction submitted · " + tx.hash + " · waiting for confirmation";
      const receipt = await tx.wait();
      if (!receipt || receipt.status !== 1) throw new Error("The KUB transaction did not succeed.");
      localStorage.setItem(storageKey, tx.hash);
      if (typeof window.__sellMeMarkOnchain === "function") window.__sellMeMarkOnchain(tx.hash);
      saleStatus.replaceChildren(document.createTextNode("Confirmed on KUB · "));
      saleStatus.append(make("a", { href: cfg.explorerUrl + "/tx/" + tx.hash, target: "_blank", rel: "noopener" }, "View transaction on KUB Scan"));
    } catch (error) {
      saleStatus.textContent = error?.message || "Unable to save sale.";
    } finally {
      busy = false;
      saveButton.textContent = "Save sale on KUB";
      refresh();
    }
  }

  injectedButton.addEventListener("click", connectInjected);
  walletConnectButton.addEventListener("click", connectWalletConnect);
  leaderboardButton.addEventListener("click", showLeaderboard);
  saveButton.addEventListener("click", saveSale);
  window.setInterval(refresh, 1000);
  refresh();
})();
