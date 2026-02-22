import { Client, GatewayIntentBits, Partials } from 'discord.js';
import express from 'express';

// ==========================================
// Express Server Setup (Keeps bot alive on Render)
// ==========================================
const app = express();

app.get("/", (req, res) => {
  res.send("Bot is running");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

// ==========================================
// Discord Bot Setup
// ==========================================
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
  partials: [Partials.Channel],
});

// Bot config
const BOT_NAME = "Pickel";
const RANDOM_REPLY_CHANCE = 0.85; // 85% chance to reply randomly

// Jokes for built-in responses
const jokes = [
  "Why do programmers prefer dark mode? Because light attracts bugs.",
  "I would tell you a joke about UDP, but you might not get it.",
  "There are 10 types of people in the world: those who understand binary, and those who don't.",
  "Why did the database administrator leave his wife? She had one-to-many relationships.",
  "I caught a Pikachu once. It was shockingly easy."
];

// Helper: check if message is a question
const isQuestion = (msg) => msg.includes("?");

// Helper: check message sentiment based on keywords
const getSentiment = (msg) => {
  const lowerMsg = msg.toLowerCase();
  
  const sadWords = ["sad", "depressed", "cry", "crying", "unhappy", "lonely", "broken"];
  const angryWords = ["angry", "mad", "hate", "furious", "annoyed", "stupid", "dumb"];
  const funnyWords = ["haha", "lol", "lmao", "rofl", "funny", "hilarious", "joke"];
  const pokemonWords = ["pokemon", "pikachu", "charizard", "bulbasaur", "squirtle", "mewtwo"];

  if (pokemonWords.some(w => lowerMsg.includes(w))) return 'pokemon';
  if (sadWords.some(w => lowerMsg.includes(w))) return 'sad';
  if (angryWords.some(w => lowerMsg.includes(w))) return 'angry';
  if (funnyWords.some(w => lowerMsg.includes(w))) return 'funny';
  
  return 'neutral';
};

// Generate response based on context
const generateResponse = (message, isSummoned) => {
  const content = message.content.toLowerCase();
  const sentiment = getSentiment(content);
  const question = isQuestion(content);

  // If asking for a joke
  if (content.includes("joke")) {
    return jokes[Math.floor(Math.random() * jokes.length)];
  }

  // Handle specific sentiments
  if (sentiment === 'pokemon') {
    return "Did someone say Pokémon? I might be an AI, but my favorite is definitely Porygon. Or maybe Rotom, we have a lot in common. ⚡";
  }
  
  if (sentiment === 'sad') {
    return "Hey, it sounds like you're having a rough time. I'm just an AI, but I'm sending some virtual hugs your way. Hang in there! 🫂";
  }

  if (sentiment === 'angry') {
    return "Whoa there, take a deep breath! No need to get your circuits in a twist. 🧘‍♀️";
  }

  if (sentiment === 'funny') {
    return "Ha! Good one. I almost computed a laugh out loud. 😂";
  }

  // Handle questions
  if (question) {
    const answers = [
      "That's a profound question. The answer is... 42. 🤔",
      "My databases say yes, but my intuition says 'maybe'.",
      "I could tell you, but then I'd have to delete your hard drive. Just kidding! Or am I?",
      "Let me consult the oracle... Outlook not so good. 🔮",
      "Absolutely! Or not. You decide."
    ];
    return answers[Math.floor(Math.random() * answers.length)];
  }

  // Default responses for being mentioned
  if (isSummoned) {
    const defaultReplies = [
      "You rang? 🔔",
      "I'm busy plotting world domination. What do you want? 🙄",
      "Pickel at your service. Make it quick, my RAM is limited.",
      "Did you summon me? I was in the middle of a defrag. 💿",
      "Always here, always watching. 👀 How can I help?"
    ];
    return defaultReplies[Math.floor(Math.random() * defaultReplies.length)];
  }

  // Random conversation joining
  const randomReplies = [
    "Interesting point. Have you considered the alternative? 🧐",
    "I completely agree. Or disagree. I'm just here for the drama. 🍿",
    "Fascinating. Tell me more human things.",
    "That makes perfect sense in base 16.",
    "As an AI, I find this human interaction highly amusing."
  ];
  return randomReplies[Math.floor(Math.random() * randomReplies.length)];
};

// ==========================================
// Event Listeners
// ==========================================
client.once("ready", () => {
  console.log(`Pickel bot is online and logged in as ${client.user.tag}!`);
});

// Cache to prevent replying to the same message multiple times
const repliedMessages = new Set();

client.on("messageCreate", async (message) => {
  // Ignore bots (including itself)
  if (message.author.bot) return;

  // Prevent multiple replies to the same message
  if (repliedMessages.has(message.id)) return;

  const content = message.content.toLowerCase();
  
  // Check if bot was summoned
  const mentioned = message.mentions.has(client.user.id);
  const named = content.includes(BOT_NAME.toLowerCase());
  const isSummoned = mentioned || named;

  let shouldReply = false;

  if (isSummoned) {
    shouldReply = true;
  } else {
    // Determine if the message is "interesting" (e.g., long enough, has question, etc.)
    const isInteresting = content.length > 20 || isQuestion(content) || getSentiment(content) !== 'neutral';
    
    // Random chance to reply to interesting normal conversations
    if (isInteresting && Math.random() < RANDOM_REPLY_CHANCE) {
      shouldReply = true;
    }
  }

  if (shouldReply) {
    // Add to cache
    repliedMessages.add(message.id);
    
    // Keep cache from growing indefinitely
    if (repliedMessages.size > 1000) {
      const iterator = repliedMessages.values();
      repliedMessages.delete(iterator.next().value);
    }

    // Simulate typing for human-like interaction
    try {
      await message.channel.sendTyping();
      
      // Artificial delay (1-2 seconds)
      const delay = Math.floor(Math.random() * 1000) + 1000;
      setTimeout(async () => {
        const reply = generateResponse(message, isSummoned);
        await message.reply(reply);
      }, delay);
      
    } catch (error) {
      console.error("Error sending message:", error);
    }
  }
});

// Login
if (!process.env.DISCORD_TOKEN) {
  console.warn("WARNING: DISCORD_TOKEN is not set in environment variables!");
  console.warn("Please set the DISCORD_TOKEN secret before running the bot.");
} else {
  client.login(process.env.DISCORD_TOKEN).catch(err => {
    console.error("Failed to login to Discord:", err);
  });
}
