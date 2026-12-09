// TALK — cozy chat with a companion. Live AI when the server has a key, otherwise the local demo brain (labelled).
// Memories: the pet may *suggest* remembering a fact; only memories the user approves are ever used.
import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useGame, toast } from '../../game/store';
import { speciesOf } from '../../game/selectors';
import { sendChat, approveMemory, deleteMemory, editMemory, addOwnMemory, clearChat, MAX_MEMORIES } from '../../game/actions/mind';
import { aiStatus, aiStatusNow } from '../../ai/client';
import { openingLine, youForm } from '../../ai/localChat';
import { ELEMENT_INFO } from '../../game/data/species';
import type { Creature, ChatMessage, MemoryNote, Mood } from '../../game/types';
import { CreatureView } from '../../art/CreatureArt';
import { R } from '../../routes';
import { Icon } from '../../ui/Icon';
import { Button, IconButton, AiBadge, Sheet, Burst, cx } from '../../ui/kit';
import { sfx } from '../../ui/sfx';
import { ELEMENT_BG, ELEMENT_DEEP, MOOD_INFO, Sparkles } from '../creatures/parts';

const QUICK = ['How are you?', 'Tell me a story', "What's your favourite food?", "Let's play!", 'Tell me a joke', 'What do you remember?'];

export default function TalkScreen() {
  const { id } = useParams();
  const c = useGame((s) => s.creatures.find((x) => x.uid === id) ?? s.creatures.find((x) => x.uid === s.activeUid) ?? s.creatures[0]);
  if (!c) return null; // App redirects to /adopt when there are no creatures
  return <Talk key={c.uid} c={c} />;
}

const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function Talk({ c }: { c: Creature }) {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const playerName = useGame((s) => s.playerName);
  const sp = speciesOf(c);
  const el = ELEMENT_INFO[sp.element];
  const [text, setText] = useState('');
  const [thinking, setThinking] = useState(false);
  const [live, setLive] = useState<boolean | null>(aiStatusNow()?.text ?? null);
  const [sheet, setSheet] = useState<'memories' | 'more' | null>(params.get('memories') ? 'memories' : null);
  const [hearts, setHearts] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const approved = c.memories.filter((m) => m.approved);
  const pending = c.memories.find((m) => !m.approved) ?? null;
  const asleep = !!c.asleepUntil && c.asleepUntil > Date.now();
  const mood: Mood = thinking ? 'curious' : asleep ? 'sleepy' : c.mood;
  const moodInfo = MOOD_INFO[mood];

  useEffect(() => { aiStatus().then((s) => setLive(s.text)); }, []);
  useEffect(() => {
    const el = listRef.current; if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: c.chat.length > 1 ? 'smooth' : 'auto' });
  }, [c.chat.length, thinking, pending?.id]);

  const opener = useMemo(() => openingLine(c, sp, playerName, approved.map((m) => m.text)), [c.uid]); // eslint-disable-line react-hooks/exhaustive-deps

  async function send(msg: string) {
    const t = msg.trim();
    if (!t || thinking) return;
    sfx('pop');
    setText('');
    setThinking(true);
    try {
      const r = await sendChat(c.uid, t, { minThinkMs: 650 + Math.min(900, t.length * 12) });
      if (r) {
        setLive(r.live);
        sfx(r.mood === 'sad' || r.mood === 'sleepy' ? 'sleep' : r.mood === 'affectionate' ? 'happy' : 'tap');
        if (r.mood === 'affectionate' || r.mood === 'excited') setHearts((h) => h + 1);
      }
    } finally { setThinking(false); }
  }

  const closeSheet = () => { setSheet(null); if (params.get('memories')) { params.delete('memories'); setParams(params, { replace: true }); } };

  return (
    <div className="flex flex-col gap-2.5" style={{ height: 'calc(100dvh - max(var(--sat), 10px) - var(--sab) - 168px)', minHeight: 470 }}>
      {/* PET HEADER */}
      <div className="relative shrink-0 overflow-hidden rounded-[28px] shadow-[0_14px_30px_-18px_rgba(42,33,64,.6)]" style={{ background: ELEMENT_BG[sp.element] }}>
        <Sparkles count={8} seed={4} color="#fff" />
        <div className="absolute -bottom-6 left-2 h-10 w-36 rounded-[50%] opacity-25 blur-[3px]" style={{ background: ELEMENT_DEEP[sp.element] }} />
        <div className="relative flex items-end gap-2 px-2 pt-1.5">
          <button className="relative -mb-1 shrink-0" onClick={() => { sfx('happy'); setHearts((h) => h + 1); }} aria-label={`Pat ${c.nickname}`}>
            <motion.div animate={thinking ? { rotate: [0, -6, 6, -4, 0], y: [0, -3, 0] } : { rotate: 0, y: 0 }} transition={thinking ? { duration: 1.2, repeat: Infinity } : { duration: 0.3 }}>
              <div className="cv-bob"><CreatureView creature={c} size={118} mood={mood} animate /></div>
            </motion.div>
            {hearts > 0 && <Burst key={hearts} kind="heart" count={8} />}
            <AnimatePresence>
              {thinking && (
                <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0, opacity: 0 }}
                  className="absolute -right-3 top-2 flex items-center gap-1 rounded-full bg-white px-2.5 py-1.5 shadow-md" aria-label={`${c.nickname} is thinking`}>
                  <Dots color={el.color} />
                </motion.div>
              )}
            </AnimatePresence>
          </button>
          <div className="min-w-0 flex-1 pb-3">
            <div className="truncate font-display text-[27px] leading-none text-ink">{c.nickname}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 font-round text-[12px] font-semibold" style={{ color: moodInfo.color }}>
                <Icon name={moodInfo.icon} size={12} />{thinking ? 'Thinking…' : moodInfo.label}
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 font-round text-[12px] font-semibold text-forest-700"><Icon name="Heart" size={12} fill="currentColor" />{Math.round(c.stats.friendship)}</span>
            </div>
            <div className="mt-1.5">{live === null ? <span className="font-round text-[11px] font-semibold text-ink-soft">Checking AI…</span> : <AiBadge live={live} label={live ? 'Live AI' : 'Local demo brain'} />}</div>
          </div>
          <div className="flex flex-col gap-2 self-start pt-1">
            <IconButton icon="BookHeart" label="Memories" badge={pending ? 1 : false} onClick={() => setSheet('memories')} />
            <IconButton icon="Ellipsis" label="More" onClick={() => setSheet('more')} />
          </div>
        </div>
      </div>

      {/* MESSAGES */}
      <div ref={listRef} className="cv-grain cv-scroll relative min-h-0 flex-1 overflow-y-auto rounded-[28px] px-3 py-3 shadow-soft ring-1 ring-black/5" aria-live="polite"
        style={{ background: `radial-gradient(120% 60% at 50% 0%, ${el.soft} 0%, rgba(255,253,247,.96) 70%), #fffdf7` }}>
        <div className="flex min-h-full flex-col justify-end gap-2">
          {c.chat.length === 0 && (
            <>
              <div className="mx-auto mb-1 rounded-full bg-forest-100 px-3 py-1 font-round text-[11px] font-semibold text-forest-700">Start of your chats with {c.nickname}</div>
              <Bubble from="pet" c={c} text={opener} />
            </>
          )}
          {c.chat.map((m, i) => <Bubble key={m.id} from={m.from} c={c} text={m.text} live={m.live} first={i === 0 || c.chat[i - 1].from !== m.from} msg={m} />)}
          {thinking && (
            <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex items-end gap-2">
              <Avatar c={c} />
              <div className="rounded-[20px] rounded-bl-md px-4 py-3" style={{ background: el.soft }}><Dots color={el.color} /></div>
            </motion.div>
          )}
        </div>
      </div>

      {/* MEMORY APPROVAL */}
      <AnimatePresence>
        {pending && !thinking && (
          <motion.div key={pending.id} initial={{ opacity: 0, y: 12, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.97 }}
            className="relative shrink-0 overflow-hidden rounded-[22px] bg-[linear-gradient(135deg,#fff6d2,#ffe8f3)] p-3 shadow-soft ring-1 ring-[#f3d58a]">
            <div className="flex items-start gap-2.5">
              <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white text-[#d9781f] shadow-sm"><Icon name="Brain" size={21} /></span>
              <div className="min-w-0 flex-1">
                <div className="font-round text-[15px] font-semibold leading-snug text-ink">Remember that {youForm(pending.text)}?</div>
                <div className="text-[11px] font-bold text-ink-soft">{c.nickname} only uses memories you approve · saved in this browser</div>
              </div>
            </div>
            <div className="mt-2.5 flex gap-2">
              <Button size="sm" className="flex-1" icon="Check" sound="sparkle" onClick={() => { approveMemory(c.uid, pending.id); setHearts((h) => h + 1); toast('Memory kept', cap(youForm(pending.text)), 'magic', 'BookHeart'); }}>Remember</Button>
              <Button size="sm" className="flex-1" variant="white" onClick={() => deleteMemory(c.uid, pending.id)}>Not now</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* QUICK REPLIES */}
      <div className="cv-noscroll -mx-4 flex shrink-0 gap-2 overflow-x-auto px-4">
        {QUICK.map((q) => (
          <motion.button key={q} whileTap={{ scale: 0.93 }} disabled={thinking} onClick={() => send(q)}
            className="shrink-0 whitespace-nowrap rounded-full bg-white px-3.5 py-2 font-round text-[13px] font-semibold text-forest-800 shadow-soft ring-1 ring-forest-300/50 disabled:opacity-50">
            {q}
          </motion.button>
        ))}
      </div>

      {/* COMPOSER */}
      <form className="flex shrink-0 items-center gap-2 rounded-[24px] bg-white p-1.5 pl-4 shadow-[0_10px_26px_-14px_rgba(29,58,34,.55)] ring-1 ring-black/5"
        onSubmit={(e) => { e.preventDefault(); send(text); inputRef.current?.focus(); }}>
        <input ref={inputRef} value={text} onChange={(e) => setText(e.target.value)} maxLength={600} enterKeyHint="send" aria-label={`Message ${c.nickname}`}
          placeholder={asleep ? `${c.nickname} is napping… whisper something` : `Say something to ${c.nickname}…`}
          className="h-11 min-w-0 flex-1 bg-transparent text-[16px] font-semibold text-ink outline-none placeholder:text-ink-soft/60" />
        <motion.button type="submit" whileTap={{ scale: 0.88 }} disabled={!text.trim() || thinking} aria-label="Send"
          className="grid size-11 shrink-0 place-items-center rounded-[18px] bg-forest-700 text-white shadow-[0_4px_0_0_#1d3a22] transition-opacity disabled:opacity-40 disabled:shadow-none">
          <Icon name="SendHorizontal" size={20} />
        </motion.button>
      </form>

      <MemoriesSheet open={sheet === 'memories'} onClose={closeSheet} c={c} />
      <MoreSheet open={sheet === 'more'} onClose={() => setSheet(null)} c={c} onSwitch={(uid) => { setSheet(null); nav(R.talk(uid), { replace: true }); }} />
    </div>
  );
}

function Dots({ color }: { color: string }) {
  return (
    <span className="flex items-center gap-1" aria-hidden>
      {[0, 1, 2].map((i) => (
        <motion.span key={i} className="size-2 rounded-full" style={{ background: color }} animate={{ y: [0, -4, 0], opacity: [0.5, 1, 0.5] }} transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.15 }} />
      ))}
    </span>
  );
}

function Avatar({ c }: { c: Creature }) {
  const sp = speciesOf(c);
  return <span className="grid size-8 shrink-0 place-items-center overflow-hidden rounded-full ring-2 ring-white" style={{ background: ELEMENT_BG[sp.element] }}><CreatureView creature={c} size={34} aura={false} /></span>;
}

function Bubble({ from, c, text, first = true, msg }: { from: ChatMessage['from']; c: Creature; text: string; live?: boolean; first?: boolean; msg?: ChatMessage }) {
  const sp = speciesOf(c);
  const el = ELEMENT_INFO[sp.element];
  const time = msg ? new Date(msg.at).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' }) : '';
  // *actions* rendered in italics
  const parts = text.split(/(\*[^*]+\*)/g).filter(Boolean);
  const body = parts.map((p, i) => (p.startsWith('*') && p.endsWith('*') ? <em key={i} className="font-bold not-italic opacity-75">{p.slice(1, -1)}</em> : <span key={i}>{p}</span>));
  if (from === 'user') {
    return (
      <motion.div initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className={cx('flex justify-end', !first && '-mt-1')}>
        <div className="max-w-[80%] rounded-[20px] rounded-br-md bg-forest-700 px-3.5 py-2.5 text-[15px] font-semibold leading-snug text-white shadow-[0_4px_10px_-6px_rgba(29,58,34,.8)]" title={time}>{text}</div>
      </motion.div>
    );
  }
  return (
    <motion.div initial={{ opacity: 0, x: -12, scale: 0.98 }} animate={{ opacity: 1, x: 0, scale: 1 }} className={cx('flex items-end gap-2', !first && '-mt-1')}>
      {first ? <Avatar c={c} /> : <span className="w-8 shrink-0" />}
      <div className="max-w-[80%] rounded-[20px] rounded-bl-md px-3.5 py-2.5 text-[15px] font-semibold leading-snug text-ink" title={time}
        style={{ background: el.soft, boxShadow: `inset 0 0 0 1.5px ${el.color}33` }}>{body}</div>
    </motion.div>
  );
}

function MemoriesSheet({ open, onClose, c }: { open: boolean; onClose: () => void; c: Creature }) {
  const approved = c.memories.filter((m) => m.approved).sort((a, b) => b.createdAt - a.createdAt);
  const pending = c.memories.filter((m) => !m.approved);
  const [own, setOwn] = useState('');
  return (
    <Sheet open={open} onClose={onClose} title={`${c.nickname}'s memories`}>
      <div className="mb-4 flex gap-2.5 rounded-2xl bg-sky/70 p-3">
        <Icon name="Info" size={18} className="mt-0.5 shrink-0 text-[#2b6cb0]" />
        <p className="text-[13px] font-bold leading-snug text-ink-soft">{c.nickname} only uses memories you approve. They’re stored in this browser’s save, so clearing site data or switching devices starts fresh. Up to {MAX_MEMORIES} memories.</p>
      </div>

      {pending.length > 0 && (
        <div className="mb-4">
          <div className="mb-2 font-round text-[13px] font-bold uppercase tracking-wider text-[#c47a00]">Waiting for you</div>
          {pending.map((m) => (
            <div key={m.id} className="mb-2 rounded-2xl bg-butter p-3">
              <div className="font-round text-[15px] font-semibold text-ink">“{cap(youForm(m.text))}”</div>
              <div className="mt-2 flex gap-2">
                <Button size="sm" icon="Check" sound="sparkle" onClick={() => approveMemory(c.uid, m.id)}>Remember</Button>
                <Button size="sm" variant="white" onClick={() => deleteMemory(c.uid, m.id)}>Dismiss</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mb-2 flex items-center justify-between font-round text-[13px] font-bold uppercase tracking-wider text-forest-700">
        <span>Remembered</span><span className="text-ink-soft">{approved.length}/{MAX_MEMORIES}</span>
      </div>
      {approved.length === 0 ? (
        <div className="mb-4 rounded-2xl border-2 border-dashed border-forest-300/70 bg-white/60 p-4 text-center">
          <Icon name="BookHeart" size={26} className="mx-auto text-forest-600" />
          <p className="mt-1 text-[13px] font-bold text-ink-soft">Nothing yet. Tell {c.nickname} what you love, like “I like drawing dragons”, then tap Remember.</p>
        </div>
      ) : (
        <ul className="mb-4 space-y-2">{approved.map((m) => <MemoryRow key={m.id} m={m} uid={c.uid} />)}</ul>
      )}

      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (addOwnMemory(c.uid, own)) { setOwn(''); sfx('sparkle'); } else sfx('error'); }}>
        <input value={own} onChange={(e) => setOwn(e.target.value)} maxLength={140} placeholder="Add one yourself, e.g. Loves pizza" aria-label="Add a memory"
          className="h-11 min-w-0 flex-1 rounded-2xl bg-white px-3 text-[15px] font-semibold text-ink outline-none ring-1 ring-black/10 focus:ring-2 focus:ring-forest-300" />
        <Button icon="Plus" disabled={own.trim().length < 2}>Add</Button>
      </form>
    </Sheet>
  );
}

function MemoryRow({ m, uid }: { m: MemoryNote; uid: string }) {
  const [edit, setEdit] = useState(false);
  const [t, setT] = useState(m.text);
  return (
    <li className="rounded-2xl bg-white p-3 ring-1 ring-black/5">
      {edit ? (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (editMemory(uid, m.id, t)) { setEdit(false); sfx('pop'); } }}>
          <input autoFocus value={t} onChange={(e) => setT(e.target.value)} maxLength={140} aria-label="Edit memory"
            className="h-10 min-w-0 flex-1 rounded-xl bg-cream px-2.5 text-[15px] font-semibold text-ink outline-none ring-1 ring-forest-300" />
          <IconButton icon="Check" label="Save memory" variant="forest" onClick={() => { if (editMemory(uid, m.id, t)) { setEdit(false); sfx('pop'); } }} />
        </form>
      ) : (
        <div className="flex items-center gap-2">
          <Icon name="Sparkle" size={15} className="shrink-0 text-[#e0a100]" />
          <div className="min-w-0 flex-1">
            <div className="font-round text-[15px] font-semibold leading-snug text-ink">{cap(youForm(m.text))}</div>
            <div className="text-[11px] font-bold text-ink-soft">{m.source === 'chat' ? 'From a chat' : 'Added by you'} · {new Date(m.createdAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</div>
          </div>
          <button aria-label="Edit memory" onClick={() => { sfx('tap'); setT(m.text); setEdit(true); }} className="grid size-9 place-items-center rounded-xl bg-forest-100 text-forest-700"><Icon name="Pencil" size={16} /></button>
          <button aria-label="Delete memory" onClick={() => { sfx('pop'); deleteMemory(uid, m.id); }} className="grid size-9 place-items-center rounded-xl bg-[#ffe1dc] text-[#a3322a]"><Icon name="Trash2" size={16} /></button>
        </div>
      )}
    </li>
  );
}

function MoreSheet({ open, onClose, c, onSwitch }: { open: boolean; onClose: () => void; c: Creature; onSwitch: (uid: string) => void }) {
  const nav = useNavigate();
  const creatures = useGame((s) => s.creatures);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => { if (!open) setConfirm(false); }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title="Chat options">
      {creatures.length > 1 && (
        <>
          <div className="mb-2 font-round text-[13px] font-bold uppercase tracking-wider text-forest-700">Talk with</div>
          <div className="cv-noscroll -mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
            {creatures.map((x) => {
              const xs = speciesOf(x);
              return (
                <motion.button key={x.uid} whileTap={{ scale: 0.92 }} onClick={() => { sfx('tap'); onSwitch(x.uid); }}
                  className={cx('flex w-[78px] shrink-0 flex-col items-center gap-1 rounded-[18px] p-1.5', x.uid === c.uid ? 'bg-forest-700 text-white' : 'bg-white text-ink ring-1 ring-black/5')}>
                  <span className="grid size-14 place-items-center overflow-hidden rounded-2xl" style={{ background: ELEMENT_BG[xs.element] }}><CreatureView creature={x} size={56} aura={false} /></span>
                  <span className="w-full truncate text-center font-round text-[12px] font-semibold">{x.nickname}</span>
                </motion.button>
              );
            })}
          </div>
        </>
      )}
      <div className="grid gap-2">
        <Button variant="soft" icon="PawPrint" onClick={() => nav(R.creature(c.uid))}>{c.nickname}’s profile</Button>
        <Button variant={confirm ? 'danger' : 'white'} icon="Eraser" disabled={c.chat.length === 0}
          onClick={() => { if (!confirm) { setConfirm(true); return; } clearChat(c.uid); setConfirm(false); onClose(); toast('Chat cleared', 'Approved memories were kept', 'info', 'Eraser'); }}>
          {c.chat.length === 0 ? 'Chat is empty' : confirm ? 'Tap again to clear chat' : 'Clear chat history'}
        </Button>
        <p className="px-1 text-center text-[12px] font-bold text-ink-soft">Keeps the last 40 messages in this browser’s save. Clearing chat keeps memories.</p>
      </div>
    </Sheet>
  );
}

