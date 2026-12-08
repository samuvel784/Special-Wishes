/** Share helpers for the greeting success screen. Pure functions, no side effects. */

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

/** Unambiguous 6-character share code (no 0/O/1/l/I). */
export function generateShortCode(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += CODE_ALPHABET.charAt(Math.floor(Math.random() * CODE_ALPHABET.length));
  }
  return code;
}

export function shareMessage(recipientName: string, link: string): string {
  return `Hey Dear ${recipientName} ❤️\n\nI made something special just for you, and it's more than just a message…\n\nIt's a little surprise filled with memories, smiles, and a message from my heart.\n\nOpen it here:\n${link}\n\nI hope it brightens your day, makes you smile, and reminds you how special you truly are ✨`;
}

export interface ShareUrls {
  whatsapp: string;
  telegram: string;
  email: string;
}

/** Creates the WhatsApp / Telegram / email share URLs for a generated greeting link. */
export function buildShareUrls(link: string, recipientName: string): ShareUrls {
  const encodedLink = encodeURIComponent(link);
  const encodedMessage = encodeURIComponent(shareMessage(recipientName, link));
  return {
    whatsapp: `https://wa.me/?text=${encodedMessage}`,
    telegram: `https://t.me/share/url?url=${encodedLink}&text=${encodedMessage}`,
    email: `mailto:?subject=${encodeURIComponent('A Special Greeting For You 💌')}&body=${encodedMessage}`,
  };
}
