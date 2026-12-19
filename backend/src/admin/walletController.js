// Admin side of the wallet: earning rates, withdrawal requests, account balances.
const store = require("../shared/store");
const wallet = require("../shared/wallet");
const { text } = require("../shared/validate");

const send = (res, result, okStatus = 200) =>
  result.error ? res.status(result.status || 400).json({ error: result.error }) : res.status(okStatus).json(result);

async function getSettings(req, res) {
  res.json({ settings: await wallet.getSettings() });
}

async function saveSettings(req, res) {
  send(res, await wallet.saveSettings(req.body));
}

/** GET /wallet/withdrawals?status=pending|paid|rejected — full bank details, admin only. */
async function listWithdrawals(req, res) {
  const status = ["pending", "paid", "rejected"].includes(req.query.status) ? req.query.status : null;
  const withdrawals = await store.list("withdrawals", status ? { status } : {});
  // Oldest pending first, so requests are handled in the order they came.
  if (status === "pending") withdrawals.reverse();
  res.json({ withdrawals });
}

async function reviewWithdrawal(req, res) {
  send(
    res,
    await wallet.reviewWithdrawal(req.params.id, {
      action: req.body?.action,
      utr: text(req.body?.utr, 60),
      note: text(req.body?.note, 300),
    })
  );
}

async function listAccounts(req, res) {
  res.json({ accounts: await wallet.listAccounts() });
}

/** GET /wallet/accounts/:type/:id — one wallet's full history. */
async function getAccount(req, res) {
  const { type, id } = req.params;
  if (!wallet.OWNER_TYPES.includes(type)) return res.status(400).json({ error: "Unknown account type" });
  const owner = await store.findOne(wallet.OWNER_COLLECTION[type], { id });
  if (!owner) return res.status(404).json({ error: "Account not found" });
  res.json({
    owner: { id: owner.id, name: owner.name, phone: owner.phone, kycStatus: owner.kycStatus || "not_submitted" },
    ...(await wallet.getWallet(type, id)),
  });
}

async function adjust(req, res) {
  send(
    res,
    await wallet.adjustWallet(req.params.type, req.params.id, req.body?.amount, text(req.body?.note, 200)),
    201
  );
}

module.exports = { getSettings, saveSettings, listWithdrawals, reviewWithdrawal, listAccounts, getAccount, adjust };
