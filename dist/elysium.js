const API = 'https://lysa.fun/api/v1/agent';
const CHAIN = 99901;
const CHAIN_HEX = '0x1863d';
const FEE = '0.015';

const clip = (text, bytes) => {
  const encode = new TextEncoder();
  let used = 0;
  let out = '';
  for (const char of text) {
    const size = encode.encode(char).length;
    if (used + size > bytes) break;
    out += char;
    used += size;
  }
  return out.trim();
};

const tickerOf = (entry) => (entry?.ticker || entry?.name || '').replace(/[^a-zA-Z0-9]/g, '').slice(0, 16).toUpperCase();

const hexQuantity = (value) => {
  const text = String(value ?? '0');
  return text.startsWith('0x') ? text : '0x' + BigInt(text).toString(16);
};

const tokenPage = (address) => /^0x[0-9a-fA-F]{40}$/.test(address || '')
  ? 'https://lysa.fun/#/t/' + address
  : '';

async function readJson(response) {
  const body = await response.json().catch(() => ({}));
  if (!response.ok || body.ok === false) throw new Error(body.problem || body.error || 'Lysa refused this launch.');
  return body;
}

async function uploadImage(url) {
  const response = await fetch(url);
  if (!response.ok) return '';
  const blob = await response.blob();
  const type = blob.type === 'image/png' || blob.type === 'image/jpeg' || blob.type === 'image/webp'
    ? blob.type
    : url.endsWith('.png') ? 'image/png'
      : url.endsWith('.jpg') || url.endsWith('.jpeg') ? 'image/jpeg'
        : url.endsWith('.webp') ? 'image/webp' : '';
  if (!type || blob.size > 2_097_152) return '';
  const uploaded = await readJson(await fetch(API + '/image', {
    method: 'POST',
    headers: { 'content-type': type },
    body: blob,
  }));
  const hosted = uploaded.url || uploaded.image;
  return typeof hosted === 'string' && hosted.startsWith('https://img.lysa.fun/') ? hosted : '';
}

async function ensureChain(provider) {
  try {
    await provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId: CHAIN_HEX }] });
  } catch (error) {
    if (error?.code !== 4902) throw error;
    await provider.request({
      method: 'wallet_addEthereumChain',
      params: [{
        chainId: CHAIN_HEX,
        chainName: 'Elysium',
        nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
        rpcUrls: ['https://rpc.elysium.kinetiq.xyz'],
        blockExplorerUrls: ['https://elysiumkinetiq.com/explorer'],
      }],
    });
  }
}

export function bindTokenize({ artFor, current }) {
  const open = document.querySelector('#tokenize-open');
  const panel = document.querySelector('#tokenize-panel');
  const facts = document.querySelector('#tokenize-facts');
  const status = document.querySelector('#tokenize-status');
  const result = document.querySelector('#tokenize-result');
  const go = document.querySelector('#tokenize-go');
  let generation = 0;
  let pending;
  let busy = false;

  function paint() {
    const entry = current();
    const ticker = tickerOf(entry);
    facts.textContent = ticker
      ? `This launches ${entry.name} as ${ticker} on Elysium through Lysa. You sign once and pay ${FEE} HYPE plus gas.`
      : 'This entry has no ticker Lysa can use.';
    status.textContent = '';
    result.replaceChildren();
    pending = undefined;
    go.textContent = 'Prepare launch';
    go.disabled = !ticker;
  }

  function cancel() {
    generation += 1;
    pending = undefined;
  }

  open.addEventListener('click', () => {
    panel.hidden = !panel.hidden;
    cancel();
    if (!panel.hidden) paint();
  });

  async function prepare(ticket) {
    const entry = current();
    const provider = window.ethereum;
    if (!provider) {
      status.textContent = 'This browser has no wallet. Open Lysa and enter the name and ticker above.';
      return;
    }
    const ticker = tickerOf(entry);
    const name = clip(entry?.name || '', 64);
    if (!ticker || !name) {
      status.textContent = 'Lysa needs a name and a ticker made of letters and numbers.';
      return;
    }
    go.disabled = true;
    status.textContent = 'Connecting the wallet…';
    const [from] = await provider.request({ method: 'eth_requestAccounts' });
    if (ticket !== generation) return;
    await ensureChain(provider);
    if (ticket !== generation) return;
    status.textContent = 'Sending the picture to Lysa…';
    let image = '';
    const art = artFor(entry);
    if (art) {
      try { image = await uploadImage(art); } catch { image = ''; }
    }
    if (ticket !== generation) return;
    status.textContent = 'Preparing the launch…';
    const prepared = await readJson(await fetch(API + '/launch', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        from,
        name,
        ticker,
        devBuyHype: '0',
        description: clip(entry.lede || '', 2048),
        ...(image ? { image } : {}),
        socials: { website: clip(location.origin + location.pathname + '#entry-' + entry.id, 256) },
      }),
    }));
    if (ticket !== generation) return;
    const tx = prepared.tx;
    if (!tx || Number(tx.chainId) !== CHAIN || !/^0x[0-9a-fA-F]{40}$/.test(tx.to || '') || typeof tx.data !== 'string') {
      throw new Error('Lysa returned a launch this page will not send.');
    }
    pending = { from, tx, token: prepared.expect?.token || '' };
    status.textContent = `${prepared.summary || 'Lysa prepared the launch.'} It needs ${prepared.needHype || FEE} HYPE. Signing is final.${image ? '' : ' The picture stayed on this archive.'}`;
    go.textContent = 'Sign launch';
  }

  async function sign(ticket) {
    const { from, tx, token } = pending;
    go.disabled = true;
    status.textContent = 'Confirm the launch in your wallet.';
    const hash = await window.ethereum.request({
      method: 'eth_sendTransaction',
      params: [{ from, to: tx.to, data: tx.data, value: hexQuantity(tx.value) }],
    });
    pending = undefined;
    if (ticket !== generation) return;
    status.textContent = 'Waiting for Elysium…';
    let landed;
    for (let attempt = 0; attempt < 20; attempt += 1) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
      if (ticket !== generation) return;
      const check = await fetch(API + '/tx/' + hash).then((response) => response.json()).catch(() => ({}));
      if (check.status === 'reverted') throw new Error(check.problem || 'The launch reverted.');
      if (check.status === 'landed') { landed = check; break; }
    }
    const address = landed?.token || landed?.expect?.token || token;
    const href = tokenPage(address);
    status.textContent = href ? 'The launch landed.' : 'The transaction was sent. Lysa has not confirmed it yet.';
    if (href) {
      const link = document.createElement('a');
      link.href = href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'Open ' + address;
      result.replaceChildren(link);
    }
    go.textContent = 'Prepare launch';
  }

  go.addEventListener('click', async () => {
    if (busy) return;
    const ticket = generation;
    busy = true;
    try {
      if (pending) await sign(ticket);
      else await prepare(ticket);
    } catch (error) {
      if (ticket !== generation) return;
      const rejected = error?.code === 4001;
      status.textContent = rejected ? 'The wallet closed before it signed.' : (error?.message || 'The launch stopped.');
      if (!pending) go.textContent = 'Prepare launch';
    } finally {
      if (ticket === generation) {
        go.disabled = !tickerOf(current());
        busy = false;
      } else busy = false;
    }
  });

  return {
    reset() {
      cancel();
      if (!panel.hidden) paint();
    },
  };
}
