const { default: makeWASocket, useMultiFileAuthState, DisconnectReason } = require('@whiskeysockets/baileys');
const pino = require('pino');

async function start() {
    const { state, saveCreds } = await useMultiFileAuthState('./session');
    const sock = makeWASocket({
        logger: pino({ level: 'silent' }),
        printQRInTerminal: false,
        auth: state,
        browser: ['AMA-RP', 'Chrome', '1.0']
    });

    sock.ev.on('creds.update', saveCreds);

    // PAIRING CODE ICI
    if (!sock.authState.creds.registered) {
        const phone = process.env.PHONE_NUMBER;
        if (phone) {
            setTimeout(async () => {
                try {
                    const code = await sock.requestPairingCode(phone);
                    console.log('=================================');
                    console.log('TON CODE PAIRING : ' + code);
                    console.log('=================================');
                } catch(e) { console.log('Erreur:', e); }
            }, 3000);
        } else {
            console.log('METS PHONE_NUMBER DANS RENDER');
        }
    }

    sock.ev.on('connection.update', (u) => {
        if (u.connection === 'open') console.log('✅ BOT CONNECTE !');
        if (u.connection === 'close') {
            const rec = u.lastDisconnect?.error?.output?.statusCode !== DisconnectReason.loggedOut;
            if (rec) start();
        }
    });

    sock.ev.on('messages.upsert', async ({ messages }) => {
        const msg = messages[0];
        if (!msg.message || msg.key.fromMe) return;
        const from = msg.key.remoteJid;
        const text = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
        if (text === '.ping') await sock.sendMessage(from, { text: 'Pong ! Bot connecté 👑' });
    });
}
start();
