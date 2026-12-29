import { t } from '../i18n/site';
import { useRef, useState } from 'react';
import setups from '../data/agentSetups.json';
import { agents, agentPromptUrl, type AgentName } from '../utils/agentLinks';

export default function AgentSetup() {
  const [selected, setSelected] = useState<AgentName | null>(null);
  const [status, setStatus] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const setup = selected ? setups[selected] : null;
  return <section className="agent-setup" aria-label={t('Agent setup')}>
    <div className="agent-strip"><p>{t('Use AAS with')}</p><div>
      {agents.map(([name, icon]) => (
        <a key={name} className="agent-brand" href={agentPromptUrl(name, setups[name].prompt)}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setSelected(name);
            setStatus('');
          }} aria-label={`${t('Set up AAS in')} ${name}`}>
          <img src={`${import.meta.env.BASE_URL}agents/${icon}.svg`} alt="" width="24" height="24" />{name}
        </a>
      ))}
    </div></div>
    {setup && selected && <div className="setup-sheet" id="app-setup">
      <div className="section-line"><h2>{t('Set up AAS in')} {selected}</h2><button onClick={() => { setSelected(null); trigger.current?.focus(); }} aria-label={t('Close setup')}>{t('Close')}</button></div>
      <p>{t('Allow your browser to open the installed app. Review the request before sending. If the app does not open, copy the prompt below.')}</p>
      <label htmlFor="setup-prompt">{t('Installation request')}</label><textarea ref={field} id="setup-prompt" readOnly value={setup.prompt} rows={5} />
      <div className="action-row"><button className="brand-button" onClick={async () => { try { await navigator.clipboard.writeText(setup.prompt); setStatus('Prompt copied. Paste it into your agent chat.'); } catch { field.current?.focus(); field.current?.select(); setStatus('Copy the selected text manually.'); } }}>{t('Copy prompt')}</button>
        <a className="text-action" href={agentPromptUrl(selected, setup.prompt)}>{t('Open')} {selected}</a>
        <a className="text-action" href={setup.guide}>{t('Setup guide')}</a>
      </div>
      <p role="status">{t(status)}</p>
    </div>}
  </section>;
}
