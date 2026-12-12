---
order: 3
description: How AChart keeps your keys and money safe when you trade.
---

# Trading safely

AChart trades through broker plugins, one for each exchange or broker. The safeguards below belong
to the app itself, so no plugin, script or theme can change them.

## Your keys

You enter API keys in fields the app draws itself, and they go straight to your operating system's
keyring. A plugin that needs a key never sees the key itself.

## Paper and live

Every account is either paper (practice money) or live (real money), and the app always marks which:

- **Live** has a solid label, a stripe and a frame around the window, in a colour only the app may
  use.
- **Paper** has a grey dashed outline and the word "Paper".

Shape tells them apart as well as colour.

## Order confirmations

Before an order goes out, the app shows the exchange, the account, live or paper, the size and
value, the profit or loss at your take profit and stop, and which plugin or script asked. Your
trust mark is on it, so a fake made by a plugin stands out.

> [!WARNING]
> If a confirmation doesn't show your trust mark, don't confirm it. Cancel, and check which
> plugins you have installed.

## Limits

- **Maximum order value.** The app refuses any order worth more than the limit you set.
- **Panic button.** One key cancels every order and stops every strategy. No plugin can take that
  key.

## Strategies

A ChartScript strategy runs in backtests and on paper only. To trade live it needs the same as a
plugin that trades live: your opt-in for that strategy, the app's confirmations, and the maximum
order value.
