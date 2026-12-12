// Turns what the user typed into a chat_id the Bot API accepts.
//   -1001234567890                 → -1001234567890
//   1234567890 (id from a t.me/c link, without -100) → -1001234567890
//   @myroom / myroom               → @myroom
//   t.me/myroom, t.me/s/myroom, t.me/myroom/15 → @myroom
//   t.me/c/1234567890/15 (post link in a private channel) → -1001234567890
//   t.me/+AbC…, t.me/joinchat/…    → error: the Bot API can't resolve invite links

export type ChannelRef = { chatId: string } | { error: string };

const USERNAME = /^[A-Za-z][A-Za-z0-9_]{3,31}$/;

export function parseChannelRef(input: string): ChannelRef {
  const text = input.trim();
  if (!text) return { error: "Enter a link, @username or ID." };

  if (/^-\d+$/.test(text)) return { chatId: text };
  if (/^\d+$/.test(text)) return { chatId: `-100${text}` };

  const username = text.startsWith("@") ? text.slice(1) : text;
  if (USERNAME.test(username)) return { chatId: `@${username}` };

  const link = text.match(/^(?:https?:\/\/)?(?:www\.)?(?:t|telegram)\.me\/(.+)$/i);
  if (link) {
    const [first, second] = link[1].split(/[/?#]/);
    if (first.startsWith("+") || first === "joinchat") {
      return { error: "Invite links don't work. Copy a link to any post in the channel instead." };
    }
    if (first === "c" && second && /^\d+$/.test(second)) return { chatId: `-100${second}` };
    const name = first === "s" ? second : first;
    if (name && USERNAME.test(name)) return { chatId: `@${name}` };
  }

  return { error: "That doesn't look like a channel link, @username or ID." };
}
