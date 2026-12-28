# Features

What similar marketplaces offer, what NFTRizz has, and what could come next. The comparison is from December 2026.

## Built

| Feature | Seen on | In NFTRizz |
| --- | --- | --- |
| Collection rankings with floor, volume and change | OpenSea, Tensor | `/collections`, sortable, over 24h, 7d or 30d |
| Trait filters and rarity | OpenSea OS2 | Collection page. Filters live in the URL, and rarity rank is on each item |
| Buy now and multi-item cart | OpenSea, Magic Eden | Item page and cart. A cart goes through completely or not at all |
| Floor sweeping | Blur, Tensor | Slider above the items grid |
| Item, collection and trait offers | Tensor | Item page and collection page. SOL is held until the offer closes |
| Price charts and listing depth | Tensor | Collection page, Analytics tab |
| Timed and reserve auctions | SuperRare | A reserve auction's 24-hour clock starts at the first bid. Bids rise by at least 10% |
| Bulk listing and portfolio value | Blur | Your profile |
| Phased drops with wallet limits | Launchpads | `/drops` |
| Creator royalties | Magic Eden, Tensor | Set per collection and paid on every sale |
| Create and mint | Rarible | `/create`, from an uploaded image or the art generators |
| Activity feed, notifications, search, favourites | Most | Header, `/activity` and profile |

Auctions also extend when a bid lands in the last 5 minutes, which stops last-second sniping.

## Left out for now

- **Real Solana transactions.** The next big step, if you want it: wallet adapter, Metaplex tokens and an on-chain escrow program on devnet. The rules in `lib/market/engine.ts` describe what that program would need to do.
- **Shared state between people.** Everything lives in one browser today. This would need a database and accounts.
- **Fungible token swaps.** The first version of the navbar had a "FungibleT" link, and OpenSea now trades tokens too. It's a separate product, so the link is gone.
- **Lending and price locks.** Blur and Tensor have these for professional traders.
- **Points and rewards.** They exist to drive volume, which a demo doesn't need.

## Sources

- [OpenSea OS2 overview](https://nftnewstoday.com/2025/04/16/everything-you-need-to-know-about-opensea-os2)
- [OpenSea and Blur compared](https://www.dextools.io/tutorials/opensea-vs-blur-nft-marketplace-comparison-2026)
- [Tensor](https://plisio.net/nft/tensor-nft)
- [Solana marketplaces compared](https://madeonsol.com/blog/best-solana-nft-marketplaces)
- [SuperRare's guide to auctions and offers](https://help.superrare.com/en/articles/4734032-seller-s-guide-to-auctions-offers-and-buy-now)
