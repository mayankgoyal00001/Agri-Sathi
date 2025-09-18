const express = require("express");
const fs = require("fs");
const csv = require("csv-parser");
const cors = require("cors");

const app = express();
app.use(cors({ origin: "http://localhost:3000" })); // allow React frontend
app.use(express.json());

let mandiData = [];
let mspData = [];

// Load mandi.csv
fs.createReadStream(__dirname + "/data/mandi.csv")
  .pipe(csv())
  .on("data", (row) => {
    mandiData.push({
      crop: row.crop ? row.crop.trim().toLowerCase() : "",
      market: row.market ? row.market.trim().toLowerCase() : "",
      price: row.price ? parseFloat(row.price) : null,
    });
  })
  .on("end", () => {
    console.log("✅ mandi.csv loaded");
  });

// Load msp.csv
fs.createReadStream(__dirname + "/data/msp.csv")
  .pipe(csv())
  .on("data", (row) => {
    mspData.push({
      crop: row.crop ? row.crop.trim().toLowerCase() : "",
      msp: row.msp ? parseFloat(row.msp) : null,
    });
  })
  .on("end", () => {
    console.log("✅ msp.csv loaded");
  });

// Test route
app.get("/", (req, res) => {
  res.send("✅ Backend is running");
});

// API endpoint
app.post("/recommend", (req, res) => {
  console.log("📩 Incoming request:", req.body); // debug log

  const { crop, market } = req.body;

  if (!crop || !market) {
    return res.status(400).json({ error: "Crop and market are required" });
  }

  const cropName = crop.trim().toLowerCase();
  const marketName = market.trim().toLowerCase();

  const mandiRow = mandiData.find(
    (row) => row.crop === cropName && row.market === marketName
  );
  const mspRow = mspData.find((row) => row.crop === cropName);

  let recommendation = "";
  if (!mandiRow && !mspRow) {
    recommendation = `No data found for ${crop}`;
  } else if (mandiRow && mspRow) {
    recommendation =
      mandiRow.price >= mspRow.msp
        ? `Sell at ${market}, price ₹${mandiRow.price} is profitable (≥ MSP ₹${mspRow.msp})`
        : `Not profitable: Market price ₹${mandiRow.price} < MSP ₹${mspRow.msp}`;
  } else if (mandiRow) {
    recommendation = `Market price at ${market} is ₹${mandiRow.price}. No MSP data available.`;
  } else if (mspRow) {
    recommendation = `MSP for ${crop} is ₹${mspRow.msp}. No market data for ${market}.`;
  }

  res.json({
    crop,
    market,
    mandiPrice: mandiRow ? mandiRow.price : null,
    msp: mspRow ? mspRow.msp : null,
    recommendation,
  });
});

const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
