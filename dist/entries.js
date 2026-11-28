import { assetMedia, expandedEntries } from './expanded.js';
const explorer = (address) => ['Ethereum token record', 'https://etherscan.io/token/' + address];
const solana = (mint) => ['Solana mint record', 'https://explorer.solana.com/address/' + mint];
const counterparty = ['Counterparty community asset chronology', 'https://forums.counterparty.io/t/counterparty-token-asset-project-timeline-for-counterparty-io/6688'];
const boysClub = ['Boy’s Club, from the publisher', 'https://www.fantagraphics.com/products/boys-club'];
const marketStudy = ['CoinGecko’s State of Memecoins research', 'https://www.coingecko.com/research/publications/state-of-memecoins-2025'];

const originalEntries = [
  {
    id: 'doge', name: 'Dogecoin', ticker: 'DOGE', chain: 'Own chain', date: '6 December 2013', art: 'doge',
    lede: 'The Shiba Inu joke that got its own blockchain.',
    body: [
      ['Meme origin', 'The Doge format paired photos of a Shiba Inu with colorful Comic Sans fragments written as the dog’s inner monologue. Jackson Palmer made a website for the idea. Billy Markus wrote the software for the original releases.'],
      ['Onchain debut', 'Dogecoin launched on December 6, 2013 as a standalone cryptocurrency. Its protocol uses Scrypt proof of work and its currency is native to the Dogecoin network, so there is no original ERC-20 contract for DOGE.'],
      ['Why it matters', 'Dogecoin made online tipping and community fundraising central to a cryptocurrency’s identity. In 2014, holders raised funds for the Jamaican bobsled team and a clean-water initiative in Kenya. Its continuity makes it a useful benchmark for later meme assets.'],
    ],
    sources: [
      ['Dogecoin Project’s official history', 'https://dogecoin.com/dogepedia/articles/history-of-dogecoin/'],
      ['Dogecoin Core source', 'https://github.com/dogecoin/dogecoin'],
      ['Dogecoin block 0', 'https://blockchair.com/dogecoin/block/0'],
    ],
  },
  {
    id: 'nyan', name: 'NyanCoin', ticker: 'NYAN', chain: 'Own chain', date: 'January 2014', art: 'nyan',
    lede: 'A rainbow-trailing pixel cat from the altcoin forum era.',
    body: [
      ['Meme origin', 'The Nyan Cat animation combined a pixel cat, a pastry body and a rainbow trail. Its instantly recognizable loop made it a natural visual identity for one of the coins that surfaced shortly after Dogecoin.'],
      ['Onchain debut', 'A January 7, 2014 BitcoinTalk giveaway documents NyanCoin already circulating among forum users. A later release announcement shows how users found builds and trading venues. The forum dates give a window into early activity.'],
      ['Why it matters', 'Coins like NYAN had to ship wallets and attract miners to an independent chain. Later meme projects could use smart-contract networks to outsource much of that infrastructure.'],
    ],
    sources: [['January 2014 giveaway thread', 'https://bitcointalk.org/index.php?topic=402231.0'], ['NyanCoin release thread', 'https://bitcointalk.org/index.php?topic=477944.msg5272329']],
  },
  {
    id: 'coinye', name: 'Coinye', ticker: 'COINYE', chain: 'Own chain', date: 'January 2014', art: 'coinye',
    lede: 'A celebrity parody from the first wave of joke altcoins.',
    body: [
      ['Meme origin', 'Early coverage described Coinye West as a cryptocurrency parody of Kanye West. A BitcoinTalk thread was already discussing the project on January 2, 2014.'],
      ['Onchain debut', 'The coin circulated during January 2014, amid a dispute over the branding. A dated demand letter documents the trademark objection and the use of the celebrity’s name in the original domain.'],
      ['Why it matters', 'Coinye illustrates an early risk of building a cryptocurrency around a public figure. The trademark dispute became part of the coin’s public history almost immediately.'],
    ],
    sources: [['BitcoinTalk discussion, January 2014', 'https://bitcointalk.org/index.php?topic=395146.msg4263553'], ['January 10 demand letter (archive)', 'https://coinye.net/mirrored/Cease%20and%20Desist%20to%20Atty%20Guido%20and%20Kanye%20West%202%20-%20January%2010%202014.pdf']],
  },
  {
    id: 'rare-pepe', name: 'Rare Pepe', ticker: 'RAREPEPE', chain: 'Bitcoin', date: 'September 2016', art: 'rare-pepe',
    lede: 'Editioned frog cards on Bitcoin before the 2023 PEPE token.',
    body: [
      ['Meme origin', 'Matt Furie’s Boy’s Club introduced Pepe the Frog in the 2000s. Online communities redrew the character and turned the idea of a supposedly rare image into a joke about scarcity.'],
      ['Onchain debut', 'In September 2016, creators began issuing Rare Pepe cards through Counterparty, which anchors its asset messages to Bitcoin transactions. RAREPEPE identifies the first card. The directory grew into a series of distinct assets with their own editions.'],
      ['Why it matters', 'Rare Pepe demonstrates a different use of memes onchain: ownership and exchange of specific collectibles. The cards predate Ethereum’s mainstream NFT boom, and their provenance lives in the Counterparty ledger.'],
    ],
    sources: [boysClub, counterparty, ['Rare Pepe directory', 'https://rarepepedirectory.com/'], ['RAREPEPE asset record', 'https://xchain.io/asset/RAREPEPE']],
  },
  {
    id: 'pepe-cash', name: 'Pepe Cash', ticker: 'PEPECASH', chain: 'Bitcoin', date: 'September 2016', art: 'cash',
    lede: 'The fungible currency of the Rare Pepe trading community.',
    body: [
      ['Meme origin', 'Pepe Cash is part of the Rare Pepe ecosystem inspired by Matt Furie’s frog. The directory brought together editions by different artists, creating an audience for a shared trading currency.'],
      ['Onchain debut', 'PEPECASH was issued in September 2016 using Counterparty. The community chronology describes it as a trading currency for Rare Pepe cards on Counterparty’s asset-for-asset exchange.'],
      ['Why it matters', 'A collectible card and a settlement token serve different roles. The same community used both years before the Ethereum token called PEPE appeared.'],
    ],
    sources: [counterparty, ['PEPECASH asset record', 'https://xchain.io/asset/PEPECASH'], ['Counterparty transaction protocol', 'https://docs.counterparty.io/']],
  },
  {
    id: 'shib', name: 'Shiba Inu', ticker: 'SHIB', chain: 'Ethereum', date: 'August 2020', art: 'shib',
    lede: 'The dog-coin format comes to Ethereum.',
    body: [
      ['Meme origin', 'SHIB took its name from the same dog breed as the Doge meme. It built an identity around a community of holders and the idea of challenging the older dog-branded coin.'],
      ['Onchain debut', 'The Ethereum SHIB contract dates to 2020. Users could hold and transfer it with Ethereum wallets and trade it through applications that support ERC-20 tokens. Dogecoin, by comparison, settles on its own network.'],
      ['Why it matters', 'SHIB helped establish that a memecoin could grow as a smart-contract asset without an independent mining network. Its community later built beyond the initial token, including the ShibaSwap exchange.'],
    ],
    sources: [explorer('0x95aD61b0a150d79219dCF64E1E6Cc01f0B64C4cE'), ['Shiba Inu ecosystem', 'https://shib.io/'], marketStudy],
  },
  {
    id: 'floki', name: 'Floki', ticker: 'FLOKI', chain: 'Ethereum', alsoOn: ['BNB Chain'], date: 'June 2021', art: 'floki',
    lede: 'A pet name that became a cross-chain brand.',
    body: [
      ['Meme origin', 'In 2021, Elon Musk posted that his Shiba Inu would be named Floki. The project’s own account connects that post to the origin of the token and its Viking-themed community identity.'],
      ['Onchain debut', 'The project dates its beginnings to 2021. Its timeline describes changes after the original launch. The contract linked here is the later recognized Ethereum token. FLOKI also has a BNB Chain deployment.'],
      ['Why it matters', 'FLOKI shows how a meme’s identity could persist across token versions and networks, making chain and contract addresses more reliable identifiers than a ticker alone.'],
    ],
    sources: [['Floki project timeline', 'https://floki.com/timeline'], explorer('0xcf0c122c6b73ff809c693db761e7baebe62b6a2e'), ['BNB Chain token record', 'https://bscscan.com/token/0xfb5b838b6cfeedc2873ab27866079ac55363d37e']],
  },
  {
    id: 'bonk', name: 'Bonk', ticker: 'BONK', chain: 'Solana', date: '25 December 2022', art: 'bonk',
    lede: 'A dog meme distributed through a Solana community airdrop.',
    body: [
      ['Meme origin', 'BONK borrows the internet’s comic “bonk” gag. Its 2022 launch tied the joke to Solana at a time when the network’s community was reeling from the wider market disruption.'],
      ['Onchain debut', 'The project dates its launch to Christmas Day 2022. In its history, it describes the early distribution as reaching developers, creators and other participants in the Solana ecosystem.'],
      ['Why it matters', 'The airdrop made distribution itself part of the meme’s story. Existing communities were a route into circulation, ahead of the much larger Solana launch wave of 2024.'],
    ],
    sources: [['BONK project history', 'https://www.bonkcoin.com/about'], solana('DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'), marketStudy],
  },
  {
    id: 'pepe', name: 'Pepe', ticker: 'PEPE', chain: 'Ethereum', date: 'April 2023', art: 'pepe',
    lede: 'The imageboard frog returns as an Ethereum token.',
    body: [
      ['Meme origin', 'Pepe’s history starts with Matt Furie’s Boy’s Club and continues through years of remixing across imageboards and social media. Different communities used the character in sharply different ways long before the token existed.'],
      ['Onchain debut', 'This entry identifies the Ethereum ERC-20 contract beginning 0x6982, which appeared in April 2023. Rare Pepe and PEPECASH are older Counterparty assets associated with the same character.'],
      ['Why it matters', 'The 2023 PEPE wave showed how a well-known character could anchor an Ethereum memecoin outside the then-familiar dog theme. The contract address identifies this token among many assets carrying the Pepe name.'],
    ],
    sources: [boysClub, explorer('0x6982508145454ce325ddbe47a25d4ec3d2311933'), marketStudy],
  },
  {
    id: 'wojak', name: 'Wojak', ticker: 'WOJAK', chain: 'Ethereum', date: 'April 2023', art: 'wojak',
    lede: '“Feels Guy” goes from reaction image to ticker.',
    body: [
      ['Meme origin', 'The bald, wistful line drawing known as Wojak or Feels Guy circulated on forums around 2009–2010. Its author remains uncertain. The simple face became a template for countless emotional reactions and character variants.'],
      ['Onchain debut', 'This record follows the Ethereum WOJAK contract beginning 0x5026, from the April 2023 meme-token wave. A later token covered by Kraken has a different Ethereum contract beginning 0x8De3. The two assets share the WOJAK ticker.'],
      ['Why it matters', 'Wojak is a case of a reusable reaction format becoming a financial identity. Its shared forum history with Pepe helps explain why the two characters repeatedly appear together in crypto memes.'],
    ],
    sources: [['Archived meme history', 'https://knowyourmeme.com/memes/wojak'], explorer('0x5026F006B85729a8b14553FAE6af249AD16c9aAb'), ['Kraken listing for the later Wojak token', 'https://blog.kraken.com/product/asset-listings/wojak-is-available-for-trading']],
  },
  {
    id: 'wif', name: 'dogwifhat', ticker: 'WIF', chain: 'Solana', date: 'November 2023', art: 'wif',
    lede: 'A photo of a dog in a pink hat becomes a Solana landmark.',
    body: [
      ['Meme origin', 'The original photo shows Achi, a Shiba Inu, in a knitted pink hat in 2018. The image circulated widely in 2019 after it was adopted as a profile picture in esports circles.'],
      ['Onchain debut', 'The Solana asset appeared in late 2023. The protocol’s explorer identifies this specific WIF by its mint address.'],
      ['Why it matters', 'WIF’s recognition came from an unusually simple visual premise. It became associated with the revival of Solana memecoin trading that gained momentum into 2024.'],
    ],
    sources: [solana('EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm'), ['Solana Compass history of WIF', 'https://solanacompass.com/projects/dogwifhat'], ['CoinGecko Q1 2024 industry report', 'https://assets.coingecko.com/reports/2024/CoinGecko-2024-Q1-Report.pdf']],
  },
  {
    id: 'bome', name: 'Book of Meme', ticker: 'BOME', chain: 'Solana', date: 'March 2024', art: 'bome',
    lede: 'Darkfarms’ meme preservation project and its Solana token.',
    body: [
      ['Meme origin', 'The artist Darkfarms developed the project out of a practice centered on Pepe-inspired digital art. In a launch-period interview, the artist discussed ambitions for preserving meme culture and building around it.'],
      ['Onchain debut', 'BOME entered circulation in March 2024 after a Solana presale. Its identity in the ledger is the mint beginning ukHH6c7. This encyclopedia shares the title and is an independent editorial project.'],
      ['Why it matters', 'BOME links the culture of collectible Pepe art to the rapid token launches of the Solana cycle. It also illustrates how talk about preserving internet culture became part of a token’s story.'],
    ],
    sources: [solana('ukHH6c7mMyiWCf1b9pnWe25TSpkDDt3H5pQZgZ74J82'), ['Launch-period interview with Darkfarms', 'https://nftnow.com/features/darkfarms-book-of-meme-bome-memecoin-feature/']],
  },
];

export const entries = [
  ...originalEntries.map(entry => {
    const media = assetMedia[entry.id];
    const data = { ...entry, year: Number(entry.date.slice(-4)), kind: 'Archive entry' };
    if (!media) return data;
    return { ...data, ...media, sources: [...entry.sources, media.media] };
  }),
  ...expandedEntries,
].sort((a, b) => a.year - b.year || Date.parse(a.date) - Date.parse(b.date));

export const chapters = [
  ['2013 to 2014', 'The joke chains', 'Dogecoin, MonaCoin and NyanCoin adapted recognizable internet characters to independent networks.', ['doge', 'monacoin', 'nyan', 'coinye', 'pandacoin']],
  ['2016 to 2018', 'Collectibles and fork culture', 'Counterparty hosted frog cards and a trading currency. Later novelty networks riffed on garlic bread and Monero.', ['rare-pepe', 'pepe-cash', 'garlicoin', 'wownero']],
  ['2020 to 2022', 'Dogs on smart-contract chains', 'SHIB and FLOKI popularized the token format. Samoyedcoin and BONK gave Solana its own early mascots.', ['shib', 'floki', 'dogelon-mars', 'samoyedcoin', 'bonk']],
  ['2023', 'Reaction faces and chain identities', 'Ethereum’s PEPE and WOJAK wave shared a year with Base’s Toshi, Cardano’s Snek and Solana’s dogwifhat.', ['pepe', 'wojak', 'turbo', 'toshi', 'snek', 'wif']],
  ['2024', 'Launchpads and animal memes', 'Pump.fun sped up Solana issuance. Animal photos, AI personas, Bitcoin Runes and Base-native communities supplied new entry points.', ['bome', 'based-brett', 'moo-deng', 'goatseus-maximus', 'dog-go-to-the-moon-rune', 'pudgy-penguins']],
  ['2025', 'Politics, social media and competition', 'Public figures and platform nostalgia became token identities. BNB Chain’s Chinese-language memes and competing Solana launchpads broadened the scene.', ['official-trump', 'melania-meme', 'vine', 'bianrensheng', 'useless-3']],
  ['2026', 'Launchpad and DEX records', 'This snapshot follows selected releases and pools through 28 November, with identity checked by chain and address.', ['launch-buttcoin', 'launch-cartoon-money', 'launch-ni-hao-cat', 'launch-the-bruhvengers']],
];
