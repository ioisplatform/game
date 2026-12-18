import fs from "fs";
import path from "path";
import crypto from "crypto";
import { Express, Request, Response } from "express";
import {
  COIN_TIER_META,
  GOLD_RECHARGE_PACKS,
  IOIS_GIFTCARD_PACKS,
  OFFICIAL_UPI_RECEIVER,
} from "../data/playCountries";
import type {
  AdminGrantCoinType,
  CoinBuyOrder,
  CoinSellOrder,
  CoinTierType,
  CoinTransferLog,
  GamerProgressClient,
  IoisGiftCardRecord,
  ScheduledCoinGrant,
} from "../types/playHub";

export interface CoinsEconomyHooks {
  dataDir: string;
  requireAdmin: (req: Request, res: Response) => boolean;
  isMemberAuthorized: (req: Request, targetUserId: string) => boolean;
  isSafeImageUrl: (url: string) => boolean;
  ensurePlayerProgress: (uid: string) => GamerProgressClient;
  awardPlayerProgress: (
    uid: string,
    opts: {
      xpDelta?: number;
      coinsDelta?: number;
      silverCoinsDelta?: number;
      diamondCoinsDelta?: number;
      familyCoinsDelta?: number;
      tokensDelta?: number;
      charmsDelta?: number;
      badge?: string;
    }
  ) => { progress: GamerProgressClient; leveledUp: boolean };
  getAllPlayerProgress: () => GamerProgressClient[];
  broadcastPlayerGrowth: (uid: string, leveledUp?: boolean) => void;
  broadcastLeaderboard: () => void;
  pushEventToUsers: (userIds: string[], event: string, payload: unknown) => void;
}

interface CoinsEconomyStore {
  buyOrders: CoinBuyOrder[];
  sellOrders: CoinSellOrder[];
  scheduledGrants: ScheduledCoinGrant[];
  ledger: CoinTransferLog[];
  giftCards: IoisGiftCardRecord[];
}

export function initCoinsEconomyEngine(app: Express, hooks: CoinsEconomyHooks) {
  const STORE_FILE = path.join(hooks.dataDir, "iois-coins-economy.json");

  const loadStore = (): CoinsEconomyStore => {
    try {
      if (fs.existsSync(STORE_FILE)) {
        const parsed = JSON.parse(fs.readFileSync(STORE_FILE, "utf-8"));
        return {
          buyOrders: Array.isArray(parsed?.buyOrders) ? parsed.buyOrders : [],
          sellOrders: Array.isArray(parsed?.sellOrders) ? parsed.sellOrders : [],
          scheduledGrants: Array.isArray(parsed?.scheduledGrants) ? parsed.scheduledGrants : [],
          ledger: Array.isArray(parsed?.ledger) ? parsed.ledger : [],
          giftCards: Array.isArray(parsed?.giftCards) ? parsed.giftCards : [],
        };
      }
    } catch (e) {
      console.warn("[CoinsEconomy] Failed to read store:", e);
    }
    return {
      buyOrders: [],
      sellOrders: [],
      scheduledGrants: [],
      ledger: [],
      giftCards: [],
    };
  };

  let store: CoinsEconomyStore = loadStore();

  const saveStore = () => {
    try {
      const tmp = `${STORE_FILE}.tmp.${process.pid}.${Date.now()}`;
      const snapshot: CoinsEconomyStore = {
        buyOrders: store.buyOrders.slice(0, 600),
        sellOrders: store.sellOrders.slice(0, 600),
        scheduledGrants: store.scheduledGrants.slice(0, 300),
        ledger: store.ledger.slice(0, 800),
        giftCards: store.giftCards.slice(0, 500),
      };
      fs.writeFileSync(tmp, JSON.stringify(snapshot, null, 2), "utf-8");
      fs.renameSync(tmp, STORE_FILE);
    } catch (e) {
      console.warn("[CoinsEconomy] Save error:", e);
    }
  };

  const buildAwardDelta = (coinType: AdminGrantCoinType, signedAmount: number) => {
    const clean = Math.round(signedAmount);
    if (coinType === "silver") return { silverCoinsDelta: clean };
    if (coinType === "diamond") return { diamondCoinsDelta: clean };
    if (coinType === "family") return { familyCoinsDelta: clean };
    return { coinsDelta: clean };
  };

  const getBalanceForType = (rec: GamerProgressClient, coinType: AdminGrantCoinType): number => {
    if (coinType === "silver") return Number(rec.silverCoins || 0);
    if (coinType === "diamond") return Number(rec.diamondCoins || 0);
    if (coinType === "family") return Number(rec.familyCoins || 0);
    return Number(rec.coins || 0);
  };

  const appendLedger = (entry: Omit<CoinTransferLog, "id" | "createdAt">) => {
    store.ledger.unshift({
      id: `clog_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`,
      ...entry,
      createdAt: new Date().toISOString(),
    });
    if (store.ledger.length > 800) {
      store.ledger = store.ledger.slice(0, 800);
    }
  };

  const processDueScheduledGrants = () => {
    const nowMs = Date.now();
    let changed = false;
    for (const grant of store.scheduledGrants) {
      if (grant.status !== "scheduled") continue;
      const dueMs = new Date(grant.scheduledFor).getTime();
      if (!Number.isFinite(dueMs) || dueMs > nowMs) continue;

      // Mark executed atomically before applying credit so concurrent passes never double-credit
      grant.status = "executed";
      grant.executedAt = new Date().toISOString();
      changed = true;

      const updated = hooks.awardPlayerProgress(grant.userId, buildAwardDelta(grant.coinType, grant.amount));
      const balanceAfter = getBalanceForType(updated.progress, grant.coinType);
      appendLedger({
        userId: grant.userId,
        userName: updated.progress.fullName || grant.userName,
        coinType: grant.coinType,
        action: "scheduled_credit",
        amountDelta: grant.amount,
        balanceAfter,
        referenceId: grant.id,
        note: grant.note || `Scheduled ${grant.coinType.toUpperCase()} coin release`,
        actor: grant.createdBy || "ADMIN_SCHEDULER",
      });

      hooks.broadcastPlayerGrowth(grant.userId, updated.leveledUp);
      hooks.pushEventToUsers([grant.userId], "coins:updated", {
        type: "scheduled_credit",
        coinType: grant.coinType,
        amount: grant.amount,
        progress: updated.progress,
      });
    }
    if (changed) {
      saveStore();
      hooks.broadcastLeaderboard();
    }
  };

  // Run scheduled coin grants check every 15s
  const schedulerInterval = setInterval(processDueScheduledGrants, 15_000);
  schedulerInterval.unref?.();

  // =========================================================================
  // HELPER: Create Pending Buy Order (8877490845@spicepay · Vikas Kumar)
  // =========================================================================
  const handleCreateBuyOrder = (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }

    const packId = req.body?.packId ? String(req.body.packId).trim() : "";
    const rawUtr = String(req.body?.utr || "").trim().toUpperCase();
    if (!/^[A-Za-z0-9_-]{6,36}$/.test(rawUtr)) {
      return res.status(400).json({
        success: false,
        error: "कृपया 8877490845@spicepay (Vikas Kumar) पर भुगतान के बाद सही 6–36 अंकों का UTR / Ref No. दर्ज करें।",
      });
    }

    // Strict Duplicate UTR guard
    const duplicateUtr = store.buyOrders.find(
      (o) => o.utr.toUpperCase() === rawUtr && o.status !== "rejected"
    );
    if (duplicateUtr) {
      return res.status(409).json({
        success: false,
        error: `यह UTR नंबर (${rawUtr}) पहले से उपयोग में है! कृपया नया Transaction UTR दर्ज करें।`,
      });
    }

    let coinTier: CoinTierType = "gold";
    let coinsAmount = 0;
    let inrAmount = 0;
    let packLabel = "";

    if (packId) {
      const pack = GOLD_RECHARGE_PACKS.find((p) => p.id === packId);
      if (!pack) {
        return res.status(400).json({ success: false, error: "अमान्य IOIS Coin Pack चुना गया।" });
      }
      coinTier = pack.tier;
      coinsAmount = pack.gold;
      inrAmount = pack.inr;
      packLabel = `${pack.gold.toLocaleString()} ${pack.tierLabel} Pack`;
    } else {
      const reqTier = String(req.body?.coinTier || "gold").toLowerCase();
      if (reqTier !== "silver" && reqTier !== "gold" && reqTier !== "diamond") {
        return res.status(400).json({ success: false, error: "अमान्य Coin Tier चुना गया।" });
      }
      coinTier = reqTier;
      const requestedInr = Math.floor(Number(req.body?.inrAmount || 0));
      if (!Number.isFinite(requestedInr) || requestedInr < 20 || requestedInr > 100_000) {
        return res.status(400).json({
          success: false,
          error: "कस्टम Buy राशि ₹20 से ₹1,00,000 के बीच होनी चाहिए।",
        });
      }
      inrAmount = requestedInr;
      const meta = COIN_TIER_META[coinTier];
      coinsAmount = Math.round(inrAmount * meta.buyCoinsPerInr);
      packLabel = `Custom ${coinsAmount.toLocaleString()} ${meta.title}`;
    }

    let screenshotUrl: string | undefined;
    if (typeof req.body?.screenshotUrl === "string" && req.body.screenshotUrl.trim()) {
      const cleanUrl = req.body.screenshotUrl.trim();
      const isSvgDataUrl = /^data:image\/svg\+xml/i.test(cleanUrl);
      if (isSvgDataUrl || !hooks.isSafeImageUrl(cleanUrl)) {
        return res.status(400).json({ success: false, error: "अमान्य पेमेंट स्क्रीनशॉट फ़ॉर्मेट (JPG/PNG/WebP उपयोग करें)।" });
      }
      screenshotUrl = cleanUrl;
    }

    const userNote = typeof req.body?.userNote === "string" ? req.body.userNote.trim().slice(0, 180) : undefined;
    const player = hooks.ensurePlayerProgress(uid);

    const order: CoinBuyOrder = {
      id: `CBUY-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
      userId: uid,
      userName: player.fullName || "IOIS Member",
      ...(packId ? { packId } : {}),
      packLabel,
      coinTier,
      coinsAmount,
      bonusCoins: 0,
      inrAmount,
      utr: rawUtr,
      upiReceiverId: OFFICIAL_UPI_RECEIVER.upiId,
      upiReceiverName: OFFICIAL_UPI_RECEIVER.payeeName,
      ...(screenshotUrl ? { screenshotUrl } : {}),
      ...(userNote ? { userNote } : {}),
      status: "pending_verification",
      createdAt: new Date().toISOString(),
    };

    store.buyOrders.unshift(order);
    saveStore();

    return res.status(201).json({
      success: true,
      pendingVerification: true,
      order,
      progress: player,
      message: `✅ पेमेंट रिक्वेस्ट (${order.id}) दर्ज हो गई! एडमिन द्वारा ${OFFICIAL_UPI_RECEIVER.upiId} (${OFFICIAL_UPI_RECEIVER.payeeName}) पर UTR वेरिफाई होते ही ${coinsAmount.toLocaleString()} IOIS ${coinTier.toUpperCase()} Coins तुरंत ट्रांसफर होंगे।`,
    });
  };

  // Compatibility alias so legacy /api/gaming/shop/recharge also enforces payment verification
  app.post("/api/gaming/shop/recharge", handleCreateBuyOrder);
  app.post("/api/coins/buy-order", handleCreateBuyOrder);

  // =========================================================================
  // USER: SELL COINS FOR INR PAYOUT (Escrows coins immediately, refund if rejected)
  // =========================================================================
  app.post("/api/coins/sell-order", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }

    const rawTier = String(req.body?.coinTier || "gold").toLowerCase();
    if (rawTier !== "silver" && rawTier !== "gold" && rawTier !== "diamond") {
      return res.status(400).json({ success: false, error: "अमान्य Coin Tier।" });
    }
    const coinTier: CoinTierType = rawTier;
    const meta = COIN_TIER_META[coinTier];

    const coinsAmount = Math.floor(Number(req.body?.coinsAmount || 0));
    if (!Number.isFinite(coinsAmount) || coinsAmount < meta.minSellCoins || coinsAmount > 1_000_000) {
      return res.status(400).json({
        success: false,
        error: `${meta.title} बेचने के लिए न्यूनतम ${meta.minSellCoins.toLocaleString()} Coins और अधिकतम 10,00,000 Coins आवश्यक हैं।`,
      });
    }

    const userUpiId = String(req.body?.userUpiId || "").trim();
    if (!/^[a-zA-Z0-9._-]{2,48}@[a-zA-Z0-9]{2,24}$/.test(userUpiId)) {
      return res.status(400).json({
        success: false,
        error: "कृपया सही Payout UPI ID दर्ज करें (जैसे: name@okaxis या mobile@spicepay)।",
      });
    }

    const accountHolderName =
      typeof req.body?.accountHolderName === "string"
        ? req.body.accountHolderName.trim().slice(0, 60)
        : undefined;

    const rec = hooks.ensurePlayerProgress(uid);
    const available = getBalanceForType(rec, coinTier);
    if (available < coinsAmount) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त ${meta.title} नहीं हैं! उपलब्ध: ${available.toLocaleString()}`,
      });
    }

    const inrPayout = Math.round(coinsAmount * meta.sellInrPerCoin * 100) / 100;
    const updated = hooks.awardPlayerProgress(uid, buildAwardDelta(coinTier, -coinsAmount));
    const balanceAfter = getBalanceForType(updated.progress, coinTier);

    const sellOrder: CoinSellOrder = {
      id: `CSELL-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
      userId: uid,
      userName: updated.progress.fullName || "IOIS Member",
      coinTier,
      coinsAmount,
      inrPayout,
      userUpiId,
      ...(accountHolderName ? { accountHolderName } : {}),
      status: "pending_payout",
      createdAt: new Date().toISOString(),
    };

    store.sellOrders.unshift(sellOrder);
    appendLedger({
      userId: uid,
      userName: updated.progress.fullName,
      coinType: coinTier,
      action: "sell_escrow",
      amountDelta: -coinsAmount,
      balanceAfter,
      referenceId: sellOrder.id,
      note: `Sell order ${coinsAmount.toLocaleString()} ${meta.title} → ₹${inrPayout} (${userUpiId})`,
      actor: uid,
    });
    saveStore();

    hooks.broadcastPlayerGrowth(uid, updated.leveledUp);
    hooks.broadcastLeaderboard();

    return res.status(201).json({
      success: true,
      order: sellOrder,
      progress: updated.progress,
      message: `✅ Sell Order (${sellOrder.id}) सबमिट! ₹${inrPayout} पेआउट Admin वेरिफिकेशन के बाद ${userUpiId} पर भेजा जाएगा।`,
    });
  });

  // =========================================================================
  // SILVER UTILITY 1: Convert IOIS Silver Coins -> Family Coins (1 Silver = 2 Family)
  // =========================================================================
  app.post("/api/coins/convert-silver-family", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const silverAmount = Math.floor(Number(req.body?.silverAmount || 0));
    if (!Number.isFinite(silverAmount) || silverAmount < 10 || silverAmount > 500_000) {
      return res.status(400).json({
        success: false,
        error: "कन्वर्ट करने के लिए कम से कम 10 IOIS Silver Coins चुनें।",
      });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const availableSilver = Number(rec.silverCoins || 0);
    if (availableSilver < silverAmount) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त IOIS Silver Coins नहीं हैं! (उपलब्ध: ${availableSilver.toLocaleString()})`,
      });
    }

    const familyCoinsAdded = silverAmount * 2;
    const updated = hooks.awardPlayerProgress(uid, {
      silverCoinsDelta: -silverAmount,
      familyCoinsDelta: familyCoinsAdded,
      xpDelta: Math.min(80, Math.max(10, Math.round(silverAmount / 10))),
    });
    appendLedger({
      userId: uid,
      userName: updated.progress.fullName,
      coinType: "family",
      action: "silver_to_family",
      amountDelta: familyCoinsAdded,
      balanceAfter: Number(updated.progress.familyCoins || 0),
      note: `${silverAmount.toLocaleString()} IOIS Silver Coins → ${familyCoinsAdded.toLocaleString()} Family Coins`,
      actor: uid,
    });
    saveStore();
    hooks.broadcastPlayerGrowth(uid, updated.leveledUp);
    return res.json({
      success: true,
      silverSpent: silverAmount,
      familyCoinsAdded,
      progress: updated.progress,
      message: `🏰 ${silverAmount.toLocaleString()} IOIS Silver से ${familyCoinsAdded.toLocaleString()} Family Coins तुरंत प्राप्त हुए!`,
    });
  });

  // =========================================================================
  // SILVER UTILITY 2: Buy Redeemable IOIS Giftcards with Silver Coins
  // =========================================================================
  app.post("/api/coins/buy-giftcard", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const packId = String(req.body?.packId || req.body?.cardPackId || "").trim();
    if (!uid || !packId || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const pack = IOIS_GIFTCARD_PACKS.find((p) => p.id === packId);
    if (!pack) {
      return res.status(400).json({ success: false, error: "अमान्य Giftcard पैक चुना गया।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const availableSilver = Number(rec.silverCoins || 0);
    if (availableSilver < pack.costSilverCoins) {
      return res.status(400).json({
        success: false,
        error: `${pack.title} के लिए ${pack.costSilverCoins} IOIS Silver Coins चाहिए (उपलब्ध: ${availableSilver})।`,
      });
    }

    const updated = hooks.awardPlayerProgress(uid, {
      silverCoinsDelta: -pack.costSilverCoins,
      xpDelta: 20,
    });
    const code = `IOIS-GC-${crypto.randomBytes(3).toString("hex").toUpperCase()}-${crypto.randomInt(100, 1000)}`;
    const card: IoisGiftCardRecord = {
      id: `gc_${Date.now()}_${crypto.randomBytes(2).toString("hex")}`,
      code,
      packId: pack.id,
      title: pack.title,
      costSilverCoins: pack.costSilverCoins,
      rewardGoldCoins: pack.rewardGoldCoins,
      rewardFamilyCoins: pack.rewardFamilyCoins,
      buyerUserId: uid,
      buyerName: updated.progress.fullName,
      status: "active",
      createdAt: new Date().toISOString(),
    };
    store.giftCards.unshift(card);
    appendLedger({
      userId: uid,
      userName: updated.progress.fullName,
      coinType: "silver",
      action: "silver_giftcard_buy",
      amountDelta: -pack.costSilverCoins,
      balanceAfter: Number(updated.progress.silverCoins || 0),
      referenceId: card.id,
      note: `Purchased Giftcard ${card.code} (${pack.title})`,
      actor: uid,
    });
    saveStore();
    hooks.broadcastPlayerGrowth(uid, updated.leveledUp);

    return res.status(201).json({
      success: true,
      giftCard: card,
      progress: updated.progress,
      message: `🎫 ${pack.title} खरीदा गया! कोड: ${card.code} — इसे स्वयं या किसी भी दोस्त को भेजकर रिडीम करें!`,
    });
  });

  app.post("/api/coins/redeem-giftcard", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const code = String(req.body?.code || "").trim().toUpperCase();
    if (!uid || !code || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन और Giftcard कोड आवश्यक हैं।" });
    }
    const card = store.giftCards.find((g) => g.code.toUpperCase() === code);
    if (!card) {
      return res.status(404).json({ success: false, error: "यह Giftcard कोड मान्य नहीं है।" });
    }
    if (card.status !== "active") {
      return res.status(409).json({
        success: false,
        error: `यह Giftcard पहले ही ${card.redeemedByName || card.redeemedByUserId} द्वारा रिडीम किया जा चुका है।`,
      });
    }

    const player = hooks.ensurePlayerProgress(uid);
    // Atomic idempotency state change before credit
    card.status = "redeemed";
    card.redeemedByUserId = uid;
    card.redeemedByName = player.fullName;
    card.redeemedAt = new Date().toISOString();

    const updated = hooks.awardPlayerProgress(uid, {
      coinsDelta: card.rewardGoldCoins,
      familyCoinsDelta: card.rewardFamilyCoins,
      xpDelta: 25,
    });
    appendLedger({
      userId: uid,
      userName: updated.progress.fullName,
      coinType: "gold",
      action: "giftcard_redeem",
      amountDelta: card.rewardGoldCoins,
      balanceAfter: Number(updated.progress.coins || 0),
      referenceId: card.id,
      note: `Redeemed Giftcard ${card.code}: +${card.rewardGoldCoins} Gold & +${card.rewardFamilyCoins} Family`,
      actor: uid,
    });
    saveStore();
    hooks.broadcastPlayerGrowth(uid, updated.leveledUp);
    hooks.broadcastLeaderboard();

    return res.json({
      success: true,
      giftCard: card,
      progress: updated.progress,
      message: `🎉 Giftcard रिडीम हुआ! +${card.rewardGoldCoins} IOIS Gold Coins और +${card.rewardFamilyCoins} Family Coins वॉलेट में जुड़े!`,
    });
  });

  // =========================================================================
  // DIAMOND UTILITY: Convert IOIS Diamond Coins -> IOIS Gold Coins (1 Diamond = 10 Gold)
  // =========================================================================
  app.post("/api/coins/convert-diamond-gold", (req: Request, res: Response) => {
    const uid = String(req.body?.userId || "").trim().toUpperCase();
    if (!uid || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const diamondAmount = Math.floor(Number(req.body?.diamondAmount || 0));
    if (!Number.isFinite(diamondAmount) || diamondAmount < 1 || diamondAmount > 100_000) {
      return res.status(400).json({ success: false, error: "कम से कम 1 IOIS Diamond Coin चुनें।" });
    }
    const rec = hooks.ensurePlayerProgress(uid);
    const availableDiamond = Number(rec.diamondCoins || 0);
    if (availableDiamond < diamondAmount) {
      return res.status(400).json({
        success: false,
        error: `पर्याप्त IOIS Diamond Coins नहीं हैं! (उपलब्ध: ${availableDiamond.toLocaleString()})`,
      });
    }

    const goldAdded = diamondAmount * 10;
    const updated = hooks.awardPlayerProgress(uid, {
      diamondCoinsDelta: -diamondAmount,
      coinsDelta: goldAdded,
      xpDelta: Math.min(100, diamondAmount * 2),
    });
    appendLedger({
      userId: uid,
      userName: updated.progress.fullName,
      coinType: "gold",
      action: "diamond_to_gold",
      amountDelta: goldAdded,
      balanceAfter: Number(updated.progress.coins || 0),
      note: `${diamondAmount.toLocaleString()} IOIS Diamond → ${goldAdded.toLocaleString()} IOIS Gold Coins`,
      actor: uid,
    });
    saveStore();
    hooks.broadcastPlayerGrowth(uid, updated.leveledUp);
    return res.json({
      success: true,
      diamondSpent: diamondAmount,
      goldAdded,
      progress: updated.progress,
      message: `💎 ${diamondAmount.toLocaleString()} IOIS Diamond से ${goldAdded.toLocaleString()} IOIS Gold Coins तुरंत प्राप्त हुए!`,
    });
  });

  // =========================================================================
  // USER WALLET & ORDERS HISTORY
  // =========================================================================
  app.get("/api/coins/my-orders", (req: Request, res: Response) => {
    processDueScheduledGrants();
    const uid = String(req.query.userId || "").trim().toUpperCase();
    if (!uid || !hooks.isMemberAuthorized(req, uid)) {
      return res.status(401).json({ success: false, error: "लॉगिन आवश्यक है।" });
    }
    const progress = hooks.ensurePlayerProgress(uid);
    return res.json({
      success: true,
      officialUpi: OFFICIAL_UPI_RECEIVER,
      progress,
      buyOrders: store.buyOrders.filter((o) => o.userId === uid).slice(0, 40),
      sellOrders: store.sellOrders.filter((o) => o.userId === uid).slice(0, 40),
      giftCards: store.giftCards
        .filter((g) => g.buyerUserId === uid || g.redeemedByUserId === uid)
        .slice(0, 30),
      ledger: store.ledger.filter((l) => l.userId === uid).slice(0, 40),
    });
  });

  // =========================================================================
  // ADMIN PANEL: COMPLETE COINS & 8877490845@spicepay VERIFICATION CONSOLE
  // =========================================================================
  app.get("/api/admin/coins/overview", (req: Request, res: Response) => {
    if (!hooks.requireAdmin(req, res)) return;
    processDueScheduledGrants();

    const allProgress = hooks.getAllPlayerProgress().filter(
      (p) => p?.userId && !String(p.userId).startsWith("BOT_")
    );

    const userWallets = allProgress
      .map((p) => ({
        userId: p.userId,
        fullName: p.fullName,
        username: p.username,
        photoUrl: p.photoUrl,
        coins: Number(p.coins || 0),
        silverCoins: Number(p.silverCoins || 0),
        diamondCoins: Number(p.diamondCoins || 0),
        familyCoins: Number(p.familyCoins || 0),
        vipLevel: Number(p.vipLevel || 0),
        updatedAt: p.updatedAt,
      }))
      .sort((a, b) => b.coins + b.diamondCoins * 10 - (a.coins + a.diamondCoins * 10));

    const pendingBuy = store.buyOrders.filter((o) => o.status === "pending_verification");
    const pendingSell = store.sellOrders.filter((o) => o.status === "pending_payout");
    const scheduled = store.scheduledGrants.filter((g) => g.status === "scheduled");

    return res.json({
      success: true,
      officialUpi: OFFICIAL_UPI_RECEIVER,
      buyOrders: store.buyOrders.slice(0, 200),
      sellOrders: store.sellOrders.slice(0, 200),
      scheduledGrants: store.scheduledGrants.slice(0, 120),
      ledger: store.ledger.slice(0, 200),
      giftCards: store.giftCards.slice(0, 100),
      userWallets,
      stats: {
        pendingBuyCount: pendingBuy.length,
        pendingBuyInr: pendingBuy.reduce((s, o) => s + (o.inrAmount || 0), 0),
        pendingSellCount: pendingSell.length,
        pendingSellInr: pendingSell.reduce((s, o) => s + (o.inrPayout || 0), 0),
        scheduledCount: scheduled.length,
        verifiedInrTotal: store.buyOrders
          .filter((o) => o.status === "verified")
          .reduce((s, o) => s + (o.inrAmount || 0), 0),
        circulatingGold: userWallets.reduce((s, u) => s + u.coins, 0),
        circulatingSilver: userWallets.reduce((s, u) => s + u.silverCoins, 0),
        circulatingDiamond: userWallets.reduce((s, u) => s + u.diamondCoins, 0),
        circulatingFamily: userWallets.reduce((s, u) => s + u.familyCoins, 0),
      },
    });
  });

  app.post("/api/admin/coins/verify-buy", (req: Request, res: Response) => {
    if (!hooks.requireAdmin(req, res)) return;

    const orderId = String(req.body?.orderId || "").trim();
    const action = String(req.body?.action || "").trim();
    if (!orderId || (action !== "verify" && action !== "reject")) {
      return res.status(400).json({ success: false, error: "अमान्य Verify अनुरोध।" });
    }

    const order = store.buyOrders.find((o) => o.id === orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: "Buy Order नहीं मिला।" });
    }
    if (order.status !== "pending_verification") {
      return res.status(409).json({
        success: false,
        error: `यह ऑर्डर पहले ही प्रोसेस हो चुका है (${order.status})।`,
      });
    }

    const adminNote =
      typeof req.body?.adminNote === "string" ? req.body.adminNote.trim().slice(0, 200) : "";

    if (action === "reject") {
      order.status = "rejected";
      order.adminNote = adminNote || "UTR / 8877490845@spicepay भुगतान सत्यापित नहीं हो सका";
      order.verifiedBy = "ADMIN";
      order.verifiedAt = new Date().toISOString();
      saveStore();
      hooks.pushEventToUsers([order.userId], "coins:updated", {
        type: "buy_rejected",
        orderId: order.id,
        reason: order.adminNote,
      });
      return res.json({
        success: true,
        order,
        message: `❌ ऑर्डर ${order.id} अस्वीकृत (Rejected) किया गया।`,
      });
    }

    const extraBonus = Math.max(0, Math.min(50_000, Math.floor(Number(req.body?.bonusCoins || 0)) || 0));
    const totalToCredit = order.coinsAmount + extraBonus;

    // Flip order status atomically before awarding
    order.status = "verified";
    order.bonusCoins = extraBonus;
    order.adminNote = adminNote || `Verified on ${OFFICIAL_UPI_RECEIVER.upiId} (${OFFICIAL_UPI_RECEIVER.payeeName})`;
    order.verifiedBy = "ADMIN";
    order.verifiedAt = new Date().toISOString();

    const targetProg = hooks.ensurePlayerProgress(order.userId);
    const firstRechargeBonus =
      order.coinTier === "gold" && !targetProg.firstRechargeClaimed && order.coinsAmount >= 600
        ? 600
        : 0;
    if (firstRechargeBonus > 0) {
      targetProg.firstRechargeClaimed = true;
      targetProg.claimedEvents = Array.from(
        new Set([...(targetProg.claimedEvents || []), "first_recharge_benefits"])
      );
    }

    const deltaObj = buildAwardDelta(order.coinTier, totalToCredit);
    const updated = hooks.awardPlayerProgress(order.userId, {
      ...deltaObj,
      ...(firstRechargeBonus > 0 ? { coinsDelta: (deltaObj.coinsDelta || 0) + firstRechargeBonus } : {}),
      charmsDelta: Math.max(10, Math.round(order.inrAmount * 0.3)),
      xpDelta: Math.max(25, Math.round(order.inrAmount * 0.5)),
      badge: order.inrAmount >= 1000 ? "gold_tycoon" : firstRechargeBonus ? "first_recharge_vip" : undefined,
    });

    appendLedger({
      userId: order.userId,
      userName: updated.progress.fullName || order.userName,
      coinType: order.coinTier,
      action: "buy_verified",
      amountDelta: totalToCredit + firstRechargeBonus,
      balanceAfter: getBalanceForType(updated.progress, order.coinTier),
      referenceId: order.id,
      note: `UTR ${order.utr} verified on ${OFFICIAL_UPI_RECEIVER.upiId} · ₹${order.inrAmount}${
        extraBonus ? ` (+${extraBonus} admin bonus)` : ""
      }`,
      actor: "ADMIN",
    });

    saveStore();
    hooks.broadcastPlayerGrowth(order.userId, updated.leveledUp);
    hooks.broadcastLeaderboard();
    hooks.pushEventToUsers([order.userId], "coins:updated", {
      type: "buy_verified",
      order,
      progress: updated.progress,
    });

    return res.json({
      success: true,
      order,
      progress: updated.progress,
      message: `✅ पेमेंट सत्यापित! ${totalToCredit.toLocaleString()} IOIS ${order.coinTier.toUpperCase()} Coins तुरंत ${updated.progress.fullName} को ट्रांसफर कर दिए गए!`,
    });
  });

  app.post("/api/admin/coins/process-sell", (req: Request, res: Response) => {
    if (!hooks.requireAdmin(req, res)) return;

    const orderId = String(req.body?.orderId || "").trim();
    const action = String(req.body?.action || "").trim();
    if (!orderId || (action !== "paid" && action !== "reject")) {
      return res.status(400).json({ success: false, error: "अमान्य Sell Process अनुरोध।" });
    }

    const order = store.sellOrders.find((o) => o.id === orderId);
    if (!order) {
      return res.status(404).json({ success: false, error: "Sell Order नहीं मिला।" });
    }
    if (order.status !== "pending_payout") {
      return res.status(409).json({ success: false, error: "यह Sell Order पहले ही प्रोसेस हो चुका है।" });
    }

    const adminNote =
      typeof req.body?.adminNote === "string" ? req.body.adminNote.trim().slice(0, 200) : "";

    if (action === "paid") {
      const payoutUtr = String(req.body?.payoutUtr || "").trim().toUpperCase();
      if (!/^[A-Za-z0-9_-]{6,36}$/.test(payoutUtr)) {
        return res.status(400).json({
          success: false,
          error: "पेआउट Paid मार्क करने के लिए 6–36 अंकों का Payout UTR दर्ज करें।",
        });
      }
      order.status = "paid";
      order.payoutUtr = payoutUtr;
      order.adminNote = adminNote || `Paid ₹${order.inrPayout} to ${order.userUpiId}`;
      order.processedAt = new Date().toISOString();

      const prog = hooks.ensurePlayerProgress(order.userId);
      appendLedger({
        userId: order.userId,
        userName: prog.fullName,
        coinType: order.coinTier,
        action: "sell_paid",
        amountDelta: 0,
        balanceAfter: getBalanceForType(prog, order.coinTier),
        referenceId: order.id,
        note: `Payout ₹${order.inrPayout} sent to ${order.userUpiId} (UTR: ${payoutUtr})`,
        actor: "ADMIN",
      });
      saveStore();
      hooks.pushEventToUsers([order.userId], "coins:updated", {
        type: "sell_paid",
        order,
      });
      return res.json({
        success: true,
        order,
        message: `✅ ₹${order.inrPayout} पेआउट Paid मार्क किया गया (UTR: ${payoutUtr})!`,
      });
    }

    // Reject & refund held coins atomically
    order.status = "rejected";
    order.adminNote = adminNote || "Payout rejected by Admin — Coins refunded to wallet";
    order.processedAt = new Date().toISOString();

    const refunded = hooks.awardPlayerProgress(
      order.userId,
      buildAwardDelta(order.coinTier, order.coinsAmount)
    );
    appendLedger({
      userId: order.userId,
      userName: refunded.progress.fullName,
      coinType: order.coinTier,
      action: "sell_refund",
      amountDelta: order.coinsAmount,
      balanceAfter: getBalanceForType(refunded.progress, order.coinTier),
      referenceId: order.id,
      note: `Sell rejected — ${order.coinsAmount.toLocaleString()} coins refunded (${order.adminNote})`,
      actor: "ADMIN",
    });
    saveStore();
    hooks.broadcastPlayerGrowth(order.userId, refunded.leveledUp);
    hooks.broadcastLeaderboard();
    hooks.pushEventToUsers([order.userId], "coins:updated", {
      type: "sell_refund",
      order,
      progress: refunded.progress,
    });

    return res.json({
      success: true,
      order,
      progress: refunded.progress,
      message: `↩️ Sell Order अस्वीकृत — ${order.coinsAmount.toLocaleString()} ${order.coinTier.toUpperCase()} Coins यूजर के वॉलेट में वापस (Refund) कर दिए गए।`,
    });
  });

  app.post("/api/admin/coins/direct-transfer", (req: Request, res: Response) => {
    if (!hooks.requireAdmin(req, res)) return;

    const uid = String(req.body?.userId || "").trim().toUpperCase();
    const coinType = String(req.body?.coinType || "").toLowerCase() as AdminGrantCoinType;
    const mode = String(req.body?.mode || "credit").toLowerCase();
    const amount = Math.floor(Number(req.body?.amount || 0));
    const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 200) : "";

    if (!uid) {
      return res.status(400).json({ success: false, error: "कृपया टारगेट User ID चुनें।" });
    }
    if (!["silver", "gold", "diamond", "family"].includes(coinType)) {
      return res.status(400).json({ success: false, error: "अमान्य Coin Type (silver/gold/diamond/family)।" });
    }
    if (!["credit", "deduct", "schedule"].includes(mode)) {
      return res.status(400).json({ success: false, error: "अमान्य Action Mode।" });
    }
    if (!Number.isFinite(amount) || amount < 1 || amount > 10_000_000) {
      return res.status(400).json({
        success: false,
        error: "कॉइन मात्रा 1 से 1,00,00,000 के बीच होनी चाहिए।",
      });
    }

    const targetProg = hooks.ensurePlayerProgress(uid);

    if (mode === "schedule") {
      const scheduledForRaw = String(req.body?.scheduledFor || "").trim();
      const parsedMs = new Date(scheduledForRaw).getTime();
      if (!scheduledForRaw || !Number.isFinite(parsedMs)) {
        return res.status(400).json({
          success: false,
          error: "शेड्यूल करने के लिए सही तारीख और समय (Date & Time) चुनें।",
        });
      }
      const grant: ScheduledCoinGrant = {
        id: `CSCH-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`,
        userId: uid,
        userName: targetProg.fullName,
        coinType,
        amount,
        scheduledFor: new Date(parsedMs).toISOString(),
        note: note || `Scheduled Admin Gift (${amount.toLocaleString()} ${coinType.toUpperCase()})`,
        status: "scheduled",
        createdBy: "ADMIN",
        createdAt: new Date().toISOString(),
      };
      store.scheduledGrants.unshift(grant);
      saveStore();
      // Immediately run check in case admin scheduled for right now / past minute
      processDueScheduledGrants();
      return res.status(201).json({
        success: true,
        scheduledGrant: grant,
        message: `⏰ ${targetProg.fullName} के लिए ${amount.toLocaleString()} IOIS ${coinType.toUpperCase()} Coins का ट्रांसफर शेड्यूल हो गया!`,
      });
    }

    if (mode === "deduct") {
      const currentBal = getBalanceForType(targetProg, coinType);
      if (currentBal < amount) {
        return res.status(400).json({
          success: false,
          error: `${targetProg.fullName} के पास केवल ${currentBal.toLocaleString()} ${coinType.toUpperCase()} Coins हैं (इससे अधिक कटौती नहीं हो सकती)।`,
        });
      }
      const updated = hooks.awardPlayerProgress(uid, buildAwardDelta(coinType, -amount));
      const balanceAfter = getBalanceForType(updated.progress, coinType);
      appendLedger({
        userId: uid,
        userName: updated.progress.fullName,
        coinType,
        action: "admin_deduct",
        amountDelta: -amount,
        balanceAfter,
        note: note || `Admin deduction (${coinType.toUpperCase()})`,
        actor: "ADMIN",
      });
      saveStore();
      hooks.broadcastPlayerGrowth(uid, updated.leveledUp);
      hooks.broadcastLeaderboard();
      hooks.pushEventToUsers([uid], "coins:updated", {
        type: "admin_deduct",
        coinType,
        amount: -amount,
        progress: updated.progress,
      });
      return res.json({
        success: true,
        progress: updated.progress,
        message: `➖ ${targetProg.fullName} के वॉलेट से ${amount.toLocaleString()} IOIS ${coinType.toUpperCase()} Coins काटे गए।`,
      });
    }

    // Instant Credit
    const updated = hooks.awardPlayerProgress(uid, buildAwardDelta(coinType, amount));
    const balanceAfter = getBalanceForType(updated.progress, coinType);
    appendLedger({
      userId: uid,
      userName: updated.progress.fullName,
      coinType,
      action: "admin_credit",
      amountDelta: amount,
      balanceAfter,
      note: note || `Admin instant transfer (${coinType.toUpperCase()})`,
      actor: "ADMIN",
    });
    saveStore();
    hooks.broadcastPlayerGrowth(uid, updated.leveledUp);
    hooks.broadcastLeaderboard();
    hooks.pushEventToUsers([uid], "coins:updated", {
      type: "admin_credit",
      coinType,
      amount,
      progress: updated.progress,
    });
    return res.json({
      success: true,
      progress: updated.progress,
      message: `⚡ ${amount.toLocaleString()} IOIS ${coinType.toUpperCase()} Coins तुरंत ${updated.progress.fullName} के खाते में ट्रांसफर हो गए!`,
    });
  });

  app.post("/api/admin/coins/cancel-schedule", (req: Request, res: Response) => {
    if (!hooks.requireAdmin(req, res)) return;
    const scheduleId = String(req.body?.scheduleId || "").trim();
    const grant = store.scheduledGrants.find((g) => g.id === scheduleId);
    if (!grant) {
      return res.status(404).json({ success: false, error: "Scheduled grant नहीं मिला।" });
    }
    if (grant.status !== "scheduled") {
      return res.status(409).json({ success: false, error: "यह शेड्यूल पहले ही पूर्ण या रद्द हो चुका है।" });
    }
    grant.status = "cancelled";
    saveStore();
    return res.json({ success: true, scheduledGrant: grant, message: "शेड्यूल ट्रांसफर रद्द कर दिया गया।" });
  });

  return {
    processDueScheduledGrants,
  };
}
