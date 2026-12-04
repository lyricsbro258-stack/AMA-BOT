const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

let players = {};

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ['AMA-RP', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    // C'EST ICI LE PAIRING CODE
    if (!sock.authState.creds.registered) {
        const phone = process.env.PHONE_NUMBER; // ex: 33612345678 sans +
        if (phone) {
            setTimeout(async () => {
                try {
                    const code = await sock.requestPairingCode(phone);
                    console.log('=================================');
                    console.log('TON CODE PAIRING : ' + code);
                    console.log('Va dans WhatsApp > Appareils lies > Lier un appareil > Lier avec un numero');
                    console.log('Tape ce code : ' + code);
                    console.log('=================================');
                } catch (e) { console.log('Erreur pairing:', e); }
            }, 3000);
        } else {
            console.log('METS PHONE_NUMBER dans Render !');
        }
    }

    sock.ev.on('connection.update', (update) => {
        const { connection, lastDisconnect } = update;
        if (connection === 'open') console.log('✅ BOT CONNECTE ! AMA-RP ONLINE');
        if (connection === 'close') {
            const shouldReconnect = lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (shouldReconnect) start();
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').toLowerCase().trim();

        if (!players[from]) players[from] = { or: 100, niveau: 1 };
        let p = players[from];

        let reply = '';
        if (text === '.menu') reply = '👑 AMA-RP - ROYAUME SINGAM 👑\n\n.ID - Ton profil\n.kingdom - Ton royaume\n.farm - Recolter\n.fight - Combattre';
        else if (text === '.id') reply = `👤 TON PROFIL\nOr: ${p.or} 🪙\nNiveau: ${p.niveau}\nRoyaume: Singam 👑`;
        else if (text === '.kingdom') reply = '🏰 ROYAUME SINGAM\nRoi: Toi 👑\nMembres: 1\nTresor: 1000 🪙';
        else if (text === '.farm') { let gain = Math.floor(Math.random()*40)+10; p.or += gain; reply = `🌾 Tu as recolte +${gain} or !\nTotal: ${p.or} 🪙`; }
        else if (text === '.fight') { p.or += 30; reply = `⚔️ COMBAT ! Tu as gagne +30 or\nTotal: ${p.or} 🪙`; }
        else if (text.startsWith('.')) reply = 'Tape .menu 👑';

        if (reply) await sock.sendMessage(from, { text: reply });
    });
}
start();
