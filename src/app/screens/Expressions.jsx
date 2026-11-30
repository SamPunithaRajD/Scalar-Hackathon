import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Button } from '../../components/Button.jsx'
import { Icon } from '../../components/icons.jsx'
import { CATEGORIES, DEFAULT_CATEGORY, MAX_LENGTH } from '../../lib/expressions.js'
import { scriptLanguage } from '../../lib/speech.js'
import { useT } from '../../i18n/i18n.jsx'
import { useCalm } from '../../motion/preference.jsx'
import { spring } from '../../motion/system.js'
import { useApp } from '../state.jsx'
import { Card, SpeakButton } from '../ui.jsx'

export function Expressions() {
  const calm = useCalm()
  const { expressions, addExpression } = useApp()
  const { t } = useT()
  const [filter, setFilter] = useState('All')
  const [adding, setAdding] = useState(false)
  const shown = useMemo(
    () => (filter === 'All' ? expressions : expressions.filter((item) => (item.category || DEFAULT_CATEGORY) === filter)),
    [expressions, filter],
  )

  return (
    <div className="grid gap-5">
      <AnimatePresence mode="wait" initial={false}>
        {adding ? (
          <motion.div key="form" initial={calm ? false : { opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card>
              <ExpressionForm
                id="new-expression"
                title={t('library.addTitle')}
                submitLabel={t('library.saveNew')}
                onSubmit={(text, category) => { if (addExpression(text, category)) setAdding(false) }}
                onCancel={() => setAdding(false)}
              />
            </Card>
          </motion.div>
        ) : (
          <motion.div key="add" initial={calm ? false : { opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Button size="xl" onClick={() => setAdding(true)}><Icon name="plus" size={20} /> {t('library.add')}</Button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label={t('library.filter')}>
        {['All', ...CATEGORIES].map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={filter === name}
            onClick={() => setFilter(name)}
            className={`relative min-h-[48px] shrink-0 rounded-full px-5 text-ui font-bold ${filter === name ? 'text-on-inverse' : 'bg-surface text-fg-muted ring-1 ring-line'}`}
          >
            {filter === name && <motion.span layoutId="expression-filter" className="absolute inset-0 rounded-full bg-inverse" transition={spring.soft} />}
            <span className="relative">{name === 'All' ? t('library.all') : t(`category.${name}`)}</span>
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <Card className="text-center">
          <p className="text-body text-fg-muted">{t(expressions.length === 0 ? 'library.none' : 'library.noneInGroup')}</p>
        </Card>
      ) : (
        <ul className="grid gap-3">
          <AnimatePresence initial={false}>
            {shown.map((item) => <ExpressionItem key={item.id} item={item} />)}
          </AnimatePresence>
        </ul>
      )}
    </div>
  )
}

function ExpressionItem({ item }) {
  const calm = useCalm()
  const { updateExpression, removeExpression, stageMessage } = useApp()
  const { t } = useT()
  const [mode, setMode] = useState('view')

  return (
    <motion.li
      layout={!calm}
      initial={calm ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, x: -20, transition: { duration: 0.2 } }}
      transition={spring.soft}
      className="rounded-3xl border border-line bg-surface p-5 shadow-soft"
    >
      {mode === 'edit' ? (
        <ExpressionForm
          id={`edit-${item.id}`}
          title={t('library.editTitle')}
          initialText={item.text}
          initialCategory={item.category}
          submitLabel={t('library.saveChanges')}
          onSubmit={(text, category) => { if (updateExpression(item.id, { text, category })) setMode('view') }}
          onCancel={() => setMode('view')}
        />
      ) : (
        <>
          <span className="inline-block rounded-full bg-accent-soft px-2.5 py-0.5 text-meta font-bold text-accent">{t(`category.${item.category || DEFAULT_CATEGORY}`)}</span>
          <p className="mt-2 text-speech" lang={scriptLanguage(item.text)}>{item.text}</p>
          {mode === 'confirm-delete' ? (
            <div className="mt-4 rounded-3xl bg-danger-soft p-4" role="alertdialog" aria-label={t('library.confirmDelete')}>
              <p className="text-ui font-bold text-danger">{t('library.confirmDelete')}</p>
              <div className="mt-3 flex flex-wrap gap-3">
                <Button variant="danger-solid" onClick={() => removeExpression(item.id)} autoFocus>{t('library.yesDelete')}</Button>
                <Button variant="line" onClick={() => setMode('view')}>{t('library.keep')}</Button>
              </div>
            </div>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <SpeakButton text={item.text} id={`lib-${item.id}`} variant="primary" />
              <Button variant="line" onClick={() => stageMessage(item.text)}><Icon name="chat" size={20} /> {t('common.use')}</Button>
              <Button variant="line" onClick={() => setMode('edit')}><Icon name="edit" size={18} /> {t('common.edit')}</Button>
              <Button variant="danger" onClick={() => setMode('confirm-delete')}><Icon name="trash" size={20} /> {t('common.delete')}</Button>
            </div>
          )}
        </>
      )}
    </motion.li>
  )
}

function ExpressionForm({ id, title, initialText = '', initialCategory = DEFAULT_CATEGORY, submitLabel, onSubmit, onCancel }) {
  const { t } = useT()
  const [text, setText] = useState(initialText)
  const [category, setCategory] = useState(initialCategory)

  return (
    <form onSubmit={(event) => { event.preventDefault(); onSubmit(text, category) }}>
      <label htmlFor={id} className="block text-ui font-bold">{title}</label>
      <textarea id={id} autoFocus value={text} maxLength={MAX_LENGTH} rows={2} onChange={(event) => setText(event.target.value)} className="field mt-2" placeholder={t('library.placeholder')} />
      <p className="mt-1 text-right text-meta text-fg-muted" aria-live="polite">{text.length} / {MAX_LENGTH}</p>
      <fieldset className="mt-2">
        <legend className="text-ui font-bold">{t('library.group')}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {CATEGORIES.map((name) => (
            <label key={name} className={`flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full border-2 px-4 text-ui ${category === name ? 'border-accent bg-accent-soft font-bold' : 'border-line'}`}>
              <input type="radio" name={`${id}-category`} className="h-5 w-5 accent-accent" checked={category === name} onChange={() => setCategory(name)} />
              {t(`category.${name}`)}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="mt-4 flex flex-wrap gap-3">
        <Button type="submit" size="xl" disabled={!text.trim()}><Icon name="save" size={18} /> {submitLabel}</Button>
        <Button variant="line" size="xl" onClick={onCancel}>{t('common.cancel')}</Button>
      </div>
    </form>
  )
}
