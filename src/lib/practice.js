const replies = {
  en: {
    water: 'I can help with water.',
    time: 'Of course. There is time.',
    thanks: 'Thank you. I am glad you said that.',
    general: [
      'Thank you for telling me. I am here with you.',
      'I understand. Take the time you need.',
      'That helps me. Would you like to say anything else?',
    ],
  },
  ta: {
    water: 'தண்ணீர் கொண்டு வருகிறேன்.',
    time: 'கண்டிப்பாக. நிறைய நேரம் இருக்கிறது.',
    thanks: 'நன்றி. நீங்கள் சொன்னது மகிழ்ச்சி.',
    general: [
      'சொன்னதற்கு நன்றி. நான் உங்களுடன் இருக்கிறேன்.',
      'புரிகிறது. உங்களுக்குத் தேவையான நேரம் எடுத்துக்கொள்ளுங்கள்.',
      'இது எனக்கு உதவுகிறது. வேறு ஏதாவது சொல்ல விரும்புகிறீர்களா?',
    ],
  },
}

const keywords = {
  water: ['water', 'தண்ணீர்', 'தண்ணி'],
  time: ['time', 'நேரம்', 'காத்திரு'],
  thanks: ['thank', 'love', 'நன்றி', 'அன்பு'],
}

let cursor = 0

export function practiceReply(message, language = 'en') {
  const set = replies[language] ?? replies.en
  const text = message.toLowerCase()
  const topic = Object.keys(keywords).find((key) => keywords[key].some((word) => text.includes(word)))
  if (topic) return set[topic]
  const reply = set.general[cursor % set.general.length]
  cursor += 1
  return reply
}
