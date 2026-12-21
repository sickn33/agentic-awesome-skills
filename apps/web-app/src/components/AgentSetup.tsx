import { useRef, useState } from 'react';
import setups from '../data/agentSetups.json';
import { agents, agentPromptUrl, type AgentName } from '../utils/agentLinks';

export default function AgentSetup() {
  const [selected, setSelected] = useState<AgentName | null>(null);
  const [status, setStatus] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLAnchorElement | null>(null);
  const setup = selected ? setups[selected] : null;
  return <section className="agent-setup" aria-label="Agent setup">
    <div className="agent-strip"><p>Use AAS with</p><div>
      {agents.map(([name, icon]) => (
        <a key={name} className="agent-brand" href={agentPromptUrl(name, setups[name].prompt)}
          onClick={(event) => {
            trigger.current = event.currentTarget;
            setSelected(name);
            setStatus('');
          }} aria-label={`Set up AAS in ${name}`}>
          <img src={`${import.meta.env.BASE_URL}agents/${icon}.svg`} alt="" width="24" height="24" />{name}
        </a>
      ))}
    </div></div>
    {setup && selected && <div className="setup-sheet" id="app-setup">
      <div className="section-line"><h2>Set up AAS in {selected}</h2><button onClick={() => { setSelected(null); trigger.current?.focus(); }} aria-label="Close setup">Close</button></div>
      <p>Allow your browser to open the installed app. Review the request before sending. If the app does not open, copy the prompt below.</p>
      <label htmlFor="setup-prompt">Installation request</label><textarea ref={field} id="setup-prompt" readOnly value={setup.prompt} rows={5} />
      <div className="action-row"><button className="brand-button" onClick={async () => { try { await navigator.clipboard.writeText(setup.prompt); setStatus('Prompt copied. Paste it into your agent chat.'); } catch { field.current?.focus(); field.current?.select(); setStatus('Copy the selected text manually.'); } }}>Copy prompt</button>
        <a className="text-action" href={agentPromptUrl(selected, setup.prompt)}>Open {selected}</a>
        <a className="text-action" href={setup.guide}>Setup guide</a>
      </div>
      <p role="status">{status}</p>
    </div>}
  </section>;
}
