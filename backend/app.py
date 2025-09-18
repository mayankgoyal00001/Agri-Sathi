from flask import Flask, request, jsonify
from flask_cors import CORS
import pandas as pd

app = Flask(__name__)
CORS(app)

# Load sample datasets
msp_df = pd.read_csv("data/msp.csv")        # govt MSP prices
mandi_df = pd.read_csv("data/mandi.csv")    # mandi prices

@app.route("/")
def home():
    return "🚜 Smart Crop Price Advisory API is running!"

@app.route("/getPrices", methods=["GET"])
def get_prices():
    crop = request.args.get("crop")
    district = request.args.get("district")

    # Get MSP for the crop
    msp = msp_df[msp_df["crop"].str.lower() == crop.lower()]["msp"].values
    msp_value = int(msp[0]) if len(msp) > 0 else None

    # Get mandi prices for crop in selected district
    local_prices = mandi_df[(mandi_df["crop"].str.lower() == crop.lower()) &
                            (mandi_df["district"].str.lower() == district.lower())]

    # Get nearby mandi prices (all other districts)
    nearby_prices = mandi_df[mandi_df["crop"].str.lower() == crop.lower()]

    return jsonify({
        "crop": crop,
        "district": district,
        "msp": msp_value,
        "local_mandi": local_prices.to_dict(orient="records"),
        "nearby_mandi": nearby_prices.to_dict(orient="records")
    })

@app.route("/recommend", methods=["GET"])
def recommend():
    crop = request.args.get("crop")
    district = request.args.get("district")

    # Get MSP
    msp = msp_df[msp_df["crop"].str.lower() == crop.lower()]["msp"].values
    msp_value = int(msp[0]) if len(msp) > 0 else None

    # Get mandi prices for that crop
    crop_mandis = mandi_df[mandi_df["crop"].str.lower() == crop.lower()]

    if crop_mandis.empty:
        return jsonify({"error": "No mandi data available for this crop"})

    best_row = crop_mandis.loc[crop_mandis["price"].idxmax()]

    if best_row["price"] >= msp_value:
        recommendation = f"Sell in {best_row['mandi']} ({best_row['district']}) at ₹{best_row['price']}"
    else:
        recommendation = f"Sell to Govt MSP center at ₹{msp_value}"

    return jsonify({
        "crop": crop,
        "district": district,
        "msp": msp_value,
        "recommendation": recommendation
    })

if __name__ == "__main__":
    app.run(debug=True)
