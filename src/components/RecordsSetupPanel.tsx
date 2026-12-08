import { Fragment, useState } from 'react'
import { runInBackground } from '../backgroundJobs'
import { formatDateTime } from '../format'
import { fieldLabel, kindFields, kindMany, kindPage, kindSection, modeLabel, offText, setupModes, type RecordKindKey, type SetupField, type SetupMode } from '../recordsSetup'
import type { RecordsSetupEnv } from '../useRecordsSetup'
import { Modal, Notice, Panel, SaveQueueStatus, SettingsSummary, WriteBlocked } from './ui'

// REC-06…REC-08: Admin → Pages & reports → Risks, improvements, AI initiatives → one kind: its On / Off and the fields
// of its form, as a summary with Edit… (UI-STANDARDS §3), saved to records-setup.json in Git. The same panel is the
// editor of the kind's page ⚙ (SET-47). Shown to the holders of "Shared setup in Git …" (storage.shared).
const title: Record<RecordKindKey, string> = { risks: 'Risk', improvements: 'Improvement', initiatives: 'Initiative' }
const help: Record<SetupField, string> = {
  description: 'A paragraph, up to 2,000 characters.',
  features: 'The Features the entry applies to, chosen from the loaded data.',
  benefit: 'What the AI initiative brings, in one line.',
}

export function RecordsSetupPanel({ kind, env }: { kind: RecordKindKey; env: RecordsSetupEnv }) {
  const { store } = env
  const saved = store.setup[kind]
  const [editing, setEditing] = useState(false)
  const always = kind === 'initiatives' ? `${title[kind]} (required), Tool (required), Status` : `${title[kind]} (required)`
  const rows: [string, string][] = [
    ['Recording', saved.on ? 'On' : `Off — no Home button, no page${kind === 'risks' ? ', no monthly question' : ''}`],
    ...kindFields[kind].map((field): [string, string] => [fieldLabel[field], modeLabel[saved.fields[field]]]),
    ['Always shown', always],
    ['Changed', store.file?.changedAt ? `${formatDateTime(store.file.changedAt)} by ${store.file.changedBy ?? ''}` : 'Never — the built-in setup (every field optional, as released)'],
  ]
  return <Panel eyebrow={`SETTINGS · ${kindSection[kind].toUpperCase()}`} title={kindSection[kind]}
    info={`Whether ${kindMany[kind]} are recorded, and which fields of the form are shown and required — for everyone, saved to Git storage (${store.path}). A hidden field keeps what was recorded before; entries recorded before always read.`}
    action={<button type="button" className="ghost" aria-label={`Edit the setup of ${kindMany[kind]}…`} disabled={Boolean(env.blocked)} title={env.blocked || undefined} onClick={() => setEditing(true)}>Edit…</button>}>
    <WriteBlocked reason={env.blocked} />
    {store.error && <Notice tone="warning">{store.path} in Git storage cannot be used ({store.error}): the built-in setup is in force — every kind on, every field optional. Saving replaces the file.</Notice>}
    <SettingsSummary rows={rows} />
    <SaveQueueStatus state={store.queue} onRetry={() => void store.retry()} />
    {editing && <SetupEditor kind={kind} env={env} onClose={() => setEditing(false)} />}
  </Panel>
}

function SetupEditor({ kind, env, onClose }: { kind: RecordKindKey; env: RecordsSetupEnv; onClose: () => void }) {
  const { store } = env
  const saved = store.setup[kind]
  const [on, setOn] = useState(saved.on)
  const [fields, setFields] = useState<Record<SetupField, SetupMode>>(saved.fields)
  const [asking, setAsking] = useState(false)
  const [saving, setSaving] = useState(false)
  const changed = on !== saved.on || kindFields[kind].some((field) => fields[field] !== saved.fields[field])
  const why = env.blocked || (!env.by ? 'Your name is not known yet: set your work email (My settings) and fetch the Time Writing data — the setup is saved with who changed it.' : saving ? 'Saving to Git — see Background jobs.' : !changed && !store.error ? 'Nothing is changed yet.' : '')
  // REC-06, REC-08: turning a kind off, or replacing a file that cannot be used, asks first.
  const needsAsk = (saved.on && !on) || Boolean(store.error)
  function save() {
    if (why) return
    setAsking(false); setSaving(true)
    const started = runInBackground(`records-setup:${kind}`, `Save the setup · ${kindPage[kind]}`, async (progress) => {
      progress('Saving to Git…')
      try {
        const detail = await store.save(kind, { on, fields }, env.by)
        env.addAudit(detail)
        onClose()
        return { text: `Saved to Git storage: ${detail}. Everyone gets it at their next start of the app.` }
      } catch (failure) { setSaving(false); return { text: `Not saved: ${failure instanceof Error ? failure.message : String(failure)}`, failed: true } }
    })
    if (!started) setSaving(false)
  }
  return <>
    <Modal eyebrow={`SETTINGS · ${kindSection[kind].toUpperCase()}`} title={`Edit the setup of ${kindMany[kind]}`} onClose={onClose}>
      <form onSubmit={(event) => { event.preventDefault(); if (needsAsk) setAsking(true); else save() }}>
        <fieldset className="plain-fieldset records-setup-fields" disabled={saving}>
          <label>Recording
            <select value={on ? 'on' : 'off'} onChange={(event) => setOn(event.target.value === 'on')}><option value="on">On</option><option value="off">Off</option></select>
          </label>
          <small>Off: the Home button, the profile-menu entry and the page {kindPage[kind]} are not shown{kind === 'risks' ? ', and the monthly question is not asked' : ''}. Nothing recorded is removed.</small>
          {kindFields[kind].map((field) => <Fragment key={field}>
            <label>{fieldLabel[field]}
              <select value={fields[field]} onChange={(event) => setFields({ ...fields, [field]: event.target.value as SetupMode })}>
                {setupModes.map((mode) => <option key={mode} value={mode}>{modeLabel[mode]}</option>)}
              </select>
            </label>
            <small>{help[field]} Optional: shown, may stay empty. Required: must be filled to save. Hidden: not in the form, the page or its export{kind === 'risks' ? ' or the Risks slide' : ''}; values recorded before are kept.</small>
          </Fragment>)}
          <small>The {title[kind].toLowerCase()} line{kind === 'initiatives' ? ', the Tool and the Status are' : ' is'} always shown{kind === 'initiatives' ? '; the title and the Tool are required' : ' and required'}.</small>
        </fieldset>
        <div className="modal-actions">
          <WriteBlocked reason={why} />
          <button type="button" className="ghost" onClick={onClose}>Cancel</button>
          <button className="primary" disabled={Boolean(why)}>{saving ? 'Saving…' : 'Save to Git'}</button>
        </div>
      </form>
    </Modal>
    {asking && <Modal eyebrow={`SETTINGS · ${kindSection[kind].toUpperCase()}`} title={saved.on && !on ? `Turn ${kindPage[kind]} off?` : `Replace ${store.path}?`} form={false} onClose={() => setAsking(false)}>
      {saved.on && !on && <p>This hides, {offText(kind).replace(/^For everyone: /, 'for everyone, ')}</p>}
      {store.error && <p>{store.path} in Git storage cannot be used ({store.error}). Saving replaces it with this setup{saved.on && !on ? '' : ' and the built-in setup of the other kinds'}.</p>}
      <div className="modal-actions">
        <button type="button" className="ghost" autoFocus onClick={() => setAsking(false)}>Cancel</button>
        <button type="button" className={saved.on && !on ? 'danger-button' : 'primary'} onClick={save}>{saved.on && !on ? `Turn ${kindPage[kind]} off` : 'Save to Git'}</button>
      </div>
    </Modal>}
  </>
}
