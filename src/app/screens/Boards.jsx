import { useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Button } from '../../components/Button.jsx'
import { Icon } from '../../components/icons.jsx'
import { useT } from '../../i18n/i18n.jsx'
import { useCalm } from '../../motion/preference.jsx'
import { press, spring } from '../../motion/system.js'
import { useApp } from '../state.jsx'
import { Card, Label, SpeakButton } from '../ui.jsx'

const FEELINGS = [
  { id: 'happy', en: 'Happy', ta: 'மகிழ்ச்சி', taForm: 'மகிழ்ச்சியாக', icon: 'smile', tint: 'bg-tint-sun' },
  { id: 'sad', en: 'Sad', ta: 'சோகம்', taForm: 'சோகமாக', icon: 'drop', tint: 'bg-tint-sky' },
  { id: 'lonely', en: 'Lonely', ta: 'தனிமை', taForm: 'தனிமையாக', icon: 'person', tint: 'bg-tint-slate' },
  { id: 'frightened', en: 'Frightened', ta: 'பயம்', taForm: 'பயமாக', icon: 'fright', tint: 'bg-tint-rose' },
  { id: 'frustrated', en: 'Frustrated', ta: 'எரிச்சல்', taForm: 'எரிச்சலாக', icon: 'zap', tint: 'bg-tint-rose' },
  { id: 'excited', en: 'Excited', ta: 'உற்சாகம்', taForm: 'உற்சாகமாக', icon: 'excited', tint: 'bg-tint-sun' },
  { id: 'tired', en: 'Tired', ta: 'சோர்வு', taForm: 'சோர்வாக', icon: 'moon', tint: 'bg-tint-sky' },
  { id: 'loved', en: 'Loved', ta: 'அன்பு', taForm: 'நேசிக்கப்படுவதாக', icon: 'heart', tint: 'bg-tint-lilac' },
  { id: 'worried', en: 'Worried', ta: 'கவலை', taForm: 'கவலையாக', icon: 'cloud', tint: 'bg-tint-slate' },
  { id: 'calm', en: 'Calm', ta: 'அமைதி', taForm: 'அமைதியாக', icon: 'calm', tint: 'bg-tint-mint' },
]

const STRENGTHS = [
  { id: 'little', label: 'feelings.little', en: 'a little', ta: 'கொஞ்சம்' },
  { id: 'normal', label: 'feelings.some', en: '', ta: '' },
  { id: 'very', label: 'feelings.very', en: 'very', ta: 'மிகவும்' },
]

const CONTEXTS = [
  { en: 'right now', ta: 'இப்போது' },
  { en: 'today', ta: 'இன்று' },
  { en: 'about my family', ta: 'என் குடும்பத்தைப் பற்றி' },
  { en: 'about my health', ta: 'என் உடல்நலத்தைப் பற்றி' },
  { en: 'about tomorrow', ta: 'நாளையைப் பற்றி' },
]

const CORE_WORDS = [
  { id: 'i', en: 'I', ta: 'எனக்கு', icon: 'person' },
  { id: 'want', en: 'want', ta: 'வேண்டும்', icon: 'arrow' },
  { id: 'need', en: 'need', ta: 'தேவை', icon: 'hand' },
  { id: 'dont-want', en: 'don’t want', ta: 'வேண்டாம்', icon: 'close' },
  { id: 'can-you', en: 'can you', ta: 'உதவுங்கள்', icon: 'help' },
  { id: 'please', en: 'please', ta: 'தயவுசெய்து', icon: 'hands' },
  { id: 'yes', en: 'yes', ta: 'ஆம்', icon: 'check' },
  { id: 'no', en: 'no', ta: 'இல்லை', icon: 'close' },
  { id: 'thanks', en: 'thank you', ta: 'நன்றி', icon: 'heart' },
]

const PICTURE_GROUPS = [
  {
    id: 'family',
    en: 'Family',
    ta: 'குடும்பம்',
    items: [
      { id: 'family', en: 'my family', ta: 'என் குடும்பம்', icon: 'family' },
      { id: 'daughter', en: 'my daughter', ta: 'என் மகள்', icon: 'person' },
      { id: 'son', en: 'my son', ta: 'என் மகன்', icon: 'person' },
      { id: 'partner', en: 'my partner', ta: 'என் வாழ்க்கைத்துணை', icon: 'heart' },
      { id: 'friend', en: 'my friend', ta: 'என் நண்பர்', icon: 'people' },
      { id: 'call', en: 'to call', ta: 'போன் செய்ய', icon: 'phone' },
    ],
  },
  {
    id: 'food',
    en: 'Food',
    ta: 'உணவு',
    items: [
      { id: 'water', en: 'water', ta: 'தண்ணீர்', icon: 'drop' },
      { id: 'tea', en: 'tea', ta: 'டீ', icon: 'cup' },
      { id: 'coffee', en: 'coffee', ta: 'காபி', icon: 'cup' },
      { id: 'breakfast', en: 'breakfast', ta: 'காலை உணவு', icon: 'bowl' },
      { id: 'eat', en: 'something to eat', ta: 'சாப்பிட ஏதாவது', icon: 'bowl' },
      { id: 'more', en: 'more', ta: 'இன்னும் கொஞ்சம்', icon: 'plus' },
    ],
  },
  {
    id: 'activities',
    en: 'Activities',
    ta: 'செயல்கள்',
    items: [
      { id: 'walk', en: 'to go for a walk', ta: 'நடக்கப் போக', icon: 'walk' },
      { id: 'tv', en: 'to watch TV', ta: 'டிவி பார்க்க', icon: 'tv' },
      { id: 'music', en: 'to listen to music', ta: 'பாட்டு கேட்க', icon: 'music' },
      { id: 'read', en: 'to read', ta: 'படிக்க', icon: 'book' },
      { id: 'rest', en: 'to rest', ta: 'ஓய்வெடுக்க', icon: 'bed' },
      { id: 'talk', en: 'to talk', ta: 'பேச', icon: 'chat' },
    ],
  },
  {
    id: 'places',
    en: 'Places',
    ta: 'இடங்கள்',
    items: [
      { id: 'home', en: 'to go home', ta: 'வீட்டுக்குப் போக', icon: 'house' },
      { id: 'outside', en: 'to go outside', ta: 'வெளியே போக', icon: 'outside' },
      { id: 'garden', en: 'the garden', ta: 'தோட்டம்', icon: 'tree' },
      { id: 'bathroom', en: 'the bathroom', ta: 'குளியலறை', icon: 'toilet' },
      { id: 'shop', en: 'the shop', ta: 'கடை', icon: 'shop' },
      { id: 'hospital', en: 'the hospital', ta: 'மருத்துவமனை', icon: 'hospital' },
    ],
  },
  {
    id: 'feelings',
    en: 'Feelings',
    ta: 'உணர்வுகள்',
    items: [
      { id: 'f-happy', en: 'happy', ta: 'மகிழ்ச்சி', icon: 'smile' },
      { id: 'f-sad', en: 'sad', ta: 'சோகம்', icon: 'drop' },
      { id: 'f-tired', en: 'tired', ta: 'சோர்வு', icon: 'moon' },
      { id: 'f-worried', en: 'worried', ta: 'கவலை', icon: 'cloud' },
      { id: 'f-pain', en: 'in pain', ta: 'வலி', icon: 'spark' },
      { id: 'f-okay', en: 'okay', ta: 'பரவாயில்லை', icon: 'check' },
    ],
  },
  {
    id: 'needs',
    en: 'Everyday Needs',
    ta: 'அன்றாடத் தேவைகள்',
    items: [
      { id: 'help', en: 'help', ta: 'உதவி', icon: 'help' },
      { id: 'medicine', en: 'my medicine', ta: 'என் மருந்து', icon: 'pill' },
      { id: 'toilet', en: 'the toilet', ta: 'கழிப்பறை', icon: 'toilet' },
      { id: 'glasses', en: 'my glasses', ta: 'என் கண்ணாடி', icon: 'glasses' },
      { id: 'blanket', en: 'a blanket', ta: 'போர்வை', icon: 'blanket' },
      { id: 'time', en: 'more time', ta: 'இன்னும் நேரம்', icon: 'wait' },
    ],
  },
]

const ALL_PICTURES = [...CORE_WORDS, ...PICTURE_GROUPS.flatMap((group) => group.items)]

function sentence(text) {
  const clean = text.replace(/\s+/g, ' ').trim()
  if (!clean) return ''
  const capital = clean.charAt(0).toUpperCase() + clean.slice(1)
  return /[.?!]$/.test(capital) ? capital : `${capital}.`
}

function joinList(words) {
  if (words.length <= 1) return words.join('')
  return `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}`
}

function feelingSentence(language, picked, strength, extra) {
  const amount = STRENGTHS.find((item) => item.id === strength)[language]
  const feelings = picked.map((id) => FEELINGS.find((item) => item.id === id))
  if (language === 'ta') {
    const forms = feelings.map((item) => (feelings.length > 1 ? `${item.taForm}வும்` : item.taForm))
    const context = CONTEXTS.find((item) => item.ta === extra)
    const before = context ? context.ta : ''
    const after = !context && extra ? `, ${extra}` : ''
    return sentence(['நான்', before, amount, ...forms, 'உணர்கிறேன்'].filter(Boolean).join(' ') + after)
  }
  return sentence(`I feel ${amount ? `${amount} ` : ''}${joinList(feelings.map((item) => item.en.toLowerCase()))}${extra ? ` ${extra}` : ''}`)
}

export function Feelings() {
  const calm = useCalm()
  const { t, language } = useT()
  const [picked, setPicked] = useState([])
  const [strength, setStrength] = useState('normal')
  const [context, setContext] = useState('')
  const [ownWords, setOwnWords] = useState('')
  const extra = ownWords.trim() || context
  const generated = picked.length ? feelingSentence(language, picked, strength, extra) : ''

  function toggle(id) {
    setPicked((list) => (list.includes(id) ? list.filter((item) => item !== id) : [...list, id]))
  }

  return (
    <div className="grid gap-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5" role="group" aria-label={t('feelings.group')}>
        {FEELINGS.map((feeling) => {
          const on = picked.includes(feeling.id)
          return (
            <motion.button
              key={feeling.id}
              type="button"
              aria-pressed={on}
              onClick={() => toggle(feeling.id)}
              whileTap={calm ? undefined : press}
              transition={spring.snappy}
              className={`relative flex min-h-[104px] flex-col items-center justify-center gap-1.5 rounded-2xl border-[3px] p-3 text-body font-bold ${on ? 'border-accent bg-surface shadow-glow' : `border-transparent ${feeling.tint}`}`}
            >
              {on && (
                <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-accent text-on-accent" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.2l2.6 2.6L11 4.4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                </span>
              )}
              <span className={on ? 'text-accent' : 'text-fg'}><Icon name={feeling.icon} size={34} /></span>
              {feeling[language]}
            </motion.button>
          )
        })}
      </div>

      <fieldset>
        <legend className="mb-2 text-ui font-bold">{t('feelings.strength')}</legend>
        <div className="grid grid-cols-3 gap-2 rounded-full bg-surface p-1.5 ring-1 ring-line">
          {STRENGTHS.map((item) => (
            <label key={item.id} className="relative flex min-h-[48px] cursor-pointer items-center justify-center rounded-full text-ui font-bold">
              <input type="radio" name="strength" className="sr-only peer" checked={strength === item.id} onChange={() => setStrength(item.id)} />
              {strength === item.id && <motion.span layoutId="strength" className="absolute inset-0 rounded-full bg-accent" transition={spring.soft} />}
              <span className={`relative ${strength === item.id ? 'text-on-accent' : 'text-fg-muted'}`}>{t(item.label)}</span>
              <span className="pointer-events-none absolute inset-0 rounded-full peer-focus-visible:ring-4 peer-focus-visible:ring-accent/40" />
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-ui font-bold">{t('feelings.addWords')} <span className="font-normal text-fg-muted">{t('feelings.optional')}</span></legend>
        <div className="flex flex-wrap gap-2">
          {CONTEXTS.map(({ [language]: item }) => {
            const on = context === item && !ownWords.trim()
            return (
              <button
                key={item}
                type="button"
                aria-pressed={on}
                onClick={() => { setOwnWords(''); setContext((current) => (current === item ? '' : item)) }}
                className={`min-h-[44px] rounded-full border-2 px-4 text-ui ${on ? 'border-accent bg-accent-soft font-bold text-accent' : 'border-line bg-surface text-fg-muted hover:border-accent/50'}`}
              >
                {item}
              </button>
            )
          })}
        </div>
        <label htmlFor="feeling-words" className="mt-3 block text-desc text-fg-muted">{t('feelings.ownWords')}</label>
        <input id="feeling-words" value={ownWords} onChange={(event) => setOwnWords(event.target.value)} className="field mt-1.5 max-w-md" placeholder={t('feelings.ownPlaceholder')} autoComplete="off" />
      </fieldset>

      <MessageBuilder key={generated} generated={generated} onClear={() => { setPicked([]); setContext(''); setOwnWords('') }} placeholder={t('feelings.placeholder')} />
    </div>
  )
}

export function Pictures() {
  const calm = useCalm()
  const { t, language } = useT()
  const [group, setGroup] = useState(PICTURE_GROUPS[0].id)
  const [sequence, setSequence] = useState([])
  const current = PICTURE_GROUPS.find((item) => item.id === group)
  const generated = sentence(sequence.map((entry) => ALL_PICTURES.find((item) => item.id === entry.id)[language]).join(' '))

  function add(id) {
    setSequence((list) => [...list, { key: `${id}-${Date.now()}`, id }])
  }

  function remove(key) {
    setSequence((list) => list.filter((entry) => entry.key !== key))
  }

  return (
    <div className="grid gap-6">
      <Card className="p-4 sm:p-5">
        <Label>{t('pictures.sentence')}</Label>
        <LayoutGroup id="strip">
          <ol className="mt-3 flex min-h-[84px] flex-wrap items-center gap-2" aria-label={t('pictures.sentenceLabel')}>
            <AnimatePresence initial={false}>
              {sequence.map((entry, i) => {
                const item = ALL_PICTURES.find((p) => p.id === entry.id)
                return (
                  <motion.li
                    key={entry.key}
                    layout={!calm}
                    initial={calm ? false : { opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={spring.soft}
                  >
                    <button
                      type="button"
                      onClick={() => remove(entry.key)}
                      aria-label={t('pictures.remove', { label: item[language], n: i + 1 })}
                      className="flex min-h-[76px] min-w-[76px] flex-col items-center justify-center gap-1 rounded-2xl bg-accent px-3 text-on-accent"
                    >
                      <Icon name={item.icon} size={30} />
                      <span className="text-label font-bold">{item[language]}</span>
                    </button>
                  </motion.li>
                )
              })}
            </AnimatePresence>
            {sequence.length === 0 && <li className="text-desc text-fg-muted">{t('pictures.empty')}</li>}
          </ol>
        </LayoutGroup>
        {sequence.length > 0 && (
          <Button variant="quiet" onClick={() => setSequence((list) => list.slice(0, -1))}><Icon name="back" size={20} /> {t('pictures.removeLast')}</Button>
        )}
      </Card>

      <section aria-labelledby="core-words">
        <p id="core-words" className="mb-2 text-ui font-bold">{t('pictures.start')}</p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
          {CORE_WORDS.map((item) => (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => add(item.id)}
              whileTap={calm ? undefined : press}
              transition={spring.snappy}
              className="flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl border border-line bg-surface-2 px-2 text-center text-ui font-bold leading-tight hover:border-accent"
            >
              <span className="text-accent"><Icon name={item.icon} size={22} /></span>
              {item[language]}
            </motion.button>
          ))}
        </div>
      </section>

      <div role="tablist" aria-label={t('pictures.groups')} className="flex gap-2 overflow-x-auto pb-1">
        {PICTURE_GROUPS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={group === item.id}
            aria-controls="picture-grid"
            onClick={() => setGroup(item.id)}
            className={`relative min-h-[48px] shrink-0 rounded-full px-5 text-ui font-bold ${group === item.id ? 'text-on-inverse' : 'bg-surface text-fg-muted ring-1 ring-line'}`}
          >
            {group === item.id && <motion.span layoutId="picture-tab" className="absolute inset-0 rounded-full bg-inverse" transition={spring.soft} />}
            <span className="relative">{item[language]}</span>
          </button>
        ))}
      </div>

      <div id="picture-grid" role="tabpanel" aria-label={current[language]} className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {current.items.map((item) => (
          <motion.button
            key={item.id}
            type="button"
            onClick={() => add(item.id)}
            whileTap={calm ? undefined : press}
            transition={spring.snappy}
            className="flex min-h-[100px] flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-line bg-surface text-body font-bold hover:border-accent"
          >
            <span className="text-accent"><Icon name={item.icon} size={34} /></span>
            {item[language]}
          </motion.button>
        ))}
      </div>

      <MessageBuilder key={generated} generated={generated} onClear={() => setSequence([])} placeholder={t('pictures.placeholder')} />
    </div>
  )
}

function MessageBuilder({ generated, onClear, placeholder }) {
  const { stageMessage, addExpression } = useApp()
  const { t } = useT()
  const [custom, setCustom] = useState(null)
  const [editing, setEditing] = useState(false)
  const message = (custom ?? generated).trim()

  return (
    <Card className="border-2 border-accent/30" aria-live="polite">
      <Label>{t('builder.message')}</Label>
      {editing ? (
        <div className="mt-2">
          <label htmlFor="builder-edit" className="sr-only">{t('builder.change')}</label>
          <textarea id="builder-edit" autoFocus value={custom ?? generated} onChange={(event) => setCustom(event.target.value)} rows={2} className="field" />
          <Button className="mt-3" onClick={() => setEditing(false)}>{t('common.done')}</Button>
        </div>
      ) : (
        <p className={`mt-1.5 min-h-[1.6rem] ${message ? 'text-speech' : 'text-desc text-fg-muted'}`}>
          {message || placeholder}
        </p>
      )}
      {!editing && (
        <div className="mt-4 flex flex-wrap gap-3">
          <SpeakButton text={message} id="builder" variant="primary" size="xl" />
          <Button size="xl" variant="line" disabled={!message} onClick={() => stageMessage(message)}><Icon name="chat" size={18} /> {t('bridge.useInChat')}</Button>
          <Button variant="quiet" disabled={!message} onClick={() => { setCustom(message); setEditing(true) }}>{t('builder.changeWords')}</Button>
          <Button variant="quiet" disabled={!message} onClick={() => addExpression(message)}>{t('common.save')}</Button>
          <Button variant="quiet" disabled={!message} onClick={() => { setCustom(null); onClear() }}>{t('common.clear')}</Button>
        </div>
      )}
    </Card>
  )
}
