
import { useEffect, useState } from "react";
import API from "../services/api";

const Wallet = () => {
  const [wallet, setWallet] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const fetchWalletData = async () => {
    try {
      const [walletResponse, transactionResponse] = await Promise.all([
        API.get("/wallet"),
        API.get("/wallet/transactions"),
      ]);

      setWallet(walletResponse.data.wallet);
      setTransactions(transactionResponse.data.transactions);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load wallet");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    const loadWallet = async () => {
      try {
        const [walletResponse, transactionResponse] = await Promise.all([
          API.get("/wallet"),
          API.get("/wallet/transactions"),
        ]);

        if (active) {
          setWallet(walletResponse.data.wallet);
          setTransactions(transactionResponse.data.transactions);
        }
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || "Unable to load wallet");
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadWallet();

    return () => {
      active = false;
    };
  }, []);

  const handleAddMoney = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    const numericAmount = Number(amount);

    if (
      !Number.isInteger(numericAmount) ||
      numericAmount <= 0 ||
      numericAmount > 100000
    ) {
      setError("Enter an amount between ₹1 and ₹1,00,000");
      return;
    }

    try {
      setAdding(true);

      const response = await API.post("/wallet/add-demo-money", {
        amount: numericAmount,
      });

      setWallet(response.data.wallet);
      setAmount("");
      setMessage(response.data.message);

      await fetchWalletData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to add demo money");
    } finally {
      setAdding(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center">Loading wallet...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8">
      <div className="mx-auto max-w-4xl space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Wallet</h1>
          <p className="mt-1 text-gray-500">
            Manage your BorrowBuddy demo wallet.
          </p>
        </div>

        <div className="rounded-2xl bg-gradient-to-r from-indigo-600 to-purple-600 p-7 text-white shadow-lg">
          <p className="text-sm opacity-80">Available Balance</p>

          <h2 className="mt-2 text-4xl font-bold">
            ₹{wallet?.balance?.toLocaleString("en-IN") ?? "0"}
          </h2>

          <p className="mt-4 text-sm opacity-80">
            BorrowBuddy Virtual Wallet · INR
          </p>
        </div>

        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <strong>Demo Wallet:</strong> This balance is virtual money for
          testing BorrowBuddy. It has no real monetary value and cannot
          be withdrawn.
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">Add Demo Money</h2>

          <form onSubmit={handleAddMoney} className="space-y-4">
            <input
              type="number"
              min="1"
              max="100000"
              step="1"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount in ₹"
              className="w-full rounded-lg border border-gray-300 px-4 py-3 outline-none focus:border-indigo-500"
              required
            />

            <button
              type="submit"
              disabled={adding}
              className="rounded-lg bg-indigo-600 px-6 py-3 font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {adding ? "Adding..." : "Add Demo Money"}
            </button>
          </form>

          {message && (
            <p className="mt-3 text-sm text-green-600">{message}</p>
          )}

          {error && (
            <p className="mt-3 text-sm text-red-600">{error}</p>
          )}
        </div>

        <div className="rounded-2xl border bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-xl font-semibold">
            Transaction History
          </h2>

          {transactions.length === 0 ? (
            <p className="text-gray-500">No transactions yet.</p>
          ) : (
            <div className="space-y-4">
              {transactions.map((transaction) => (
                <div
                  key={transaction._id}
                  className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-4 last:border-0"
                >
                  <div>
                    <p className="font-medium text-gray-800">
                      {transaction.description}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(transaction.createdAt).toLocaleString()}
                    </p>
                  </div>

                  <div className="text-right">
                    <p
                      className={`font-semibold ${
                        transaction.type === "credit"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {transaction.type === "credit" ? "+" : "-"}₹
                      {transaction.amount.toLocaleString("en-IN")}
                    </p>
                    <p className="text-xs text-gray-500">
                      Balance: ₹
                      {transaction.balanceAfter.toLocaleString("en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Wallet;
