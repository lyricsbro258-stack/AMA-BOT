from flask import Flask, request, jsonify
import os, random, requests

app = Flask(__name__)
VERIFY_TOKEN = os.environ.get("VERIFY_TOKEN", "ama123")
WHATSAPP_TOKEN = os.environ.get("WHATSAPP_TOKEN")
PHONE_ID = os.environ.get("PHONE_NUMBER_ID")

players = {}

def send(to, text):
    url = f"https://graph.facebook.com/v21.0/{PHONE_ID}/messages"
    headers = {"Authorization": f"Bearer {WHATSAPP_TOKEN}", "Content-Type": "application/json"}
    data = {"messaging_product": "whatsapp", "to": to, "type": "text", "text": {"body": text}}
    try:
        requests.post(url, headers=headers, json=data)
    except Exception as e:
        print("Erreur envoi:", e)

@app.route("/", methods=["GET"])
def home():
    return "AMA-RP BOT ONLINE 👑"

@app.route("/webhook", methods=["GET"])
def verify():
    if request.args.get("hub.verify_token") == VERIFY_TOKEN:
        return request.args.get("hub.challenge")
    return "Erreur", 403

@app.route("/webhook", methods=["POST"])
def webhook():
    data = request.get_json()
    try:
        value = data['entry'][0]['changes'][0]['value']
        if 'messages' not in value:
            return jsonify({"ok": True})
        msg = value['messages'][0]
        frm = msg['from']
        text = msg['text']['body'].lower().strip()

        if frm not in players:
            players[frm] = {"or": 100, "niveau": 1}
        p = players[frm]

        if text == ".menu":
            send(frm, "👑 AMA-RP - ROYAUME SINGAM 👑\n\n.ID - Ton profil\n.kingdom - Ton royaume\n.farm - Recolter\n.fight - Combattre\n\nTape .ID pour commencer !")
        elif text == ".id":
            send(frm, f"👤 TON PROFIL\nOr: {p['or']} 🪙\nNiveau: {p['niveau']}\nRoyaume: Singam 👑")
        elif text == ".kingdom":
            send(frm, "🏰 ROYAUME SINGAM\nRoi: Toi 👑\nMembres: 1\nTresor: 1000 🪙")
        elif text == ".farm":
            gain = random.randint(10, 50)
            p["or"] += gain
            send(frm, f"🌾 Tu as recolte +{gain} or !\nTotal: {p['or']} 🪙")
        elif text == ".fight":
            p["or"] += 30
            send(frm, f"⚔️ COMBAT !\nTu as gagne le combat ! +30 or\nTotal: {p['or']} 🪙")
        else:
            send(frm, "Tape .menu pour voir les commandes 👑")
    except Exception as e:
        print(e)
    return jsonify({"ok": True})

if __name__ == "__main__":
    port = int(os.environ.get("PORT", 10000))
    app.run(host="0.0.0.0", port=port)
