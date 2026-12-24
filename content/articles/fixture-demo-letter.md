---
date: 2026-12-22T18:00:00Z
updated: 2026-12-23T18:00:00Z
title: A program is a letter to a machine that hasn’t been built yet
summary: "I wrote Note G for hardware that existed only as drawings. It turns out that is a good way to write: you explain everything, because nothing can fill the gaps for you."
category:
  - engines
  - writing
syndication:
  - https://example.social/@ada/38
  - https://bsky.app/profile/example.com/post/3kletter
---

When you write for a machine you can’t run, you lose the habit of trying things to see what happens. Every step has to be argued. What goes into the store, what comes out, and which card turns up next.

## The table beside me

I kept a table beside me with one row for each operation, and crossed nothing out. It took three evenings and most of a candle. The [whole note](https://en.wikipedia.org/wiki/Note_G) fits on one large sheet, if you fold it.

![A bundle of old letters tied with string, a fountain pen and a bottle of ink](../../demo/media/letters.jpg)

> You explain everything, because nothing can fill the gaps for you.

What the table taught me is that a program is mostly bookkeeping:

1. Name the variable
2. Name the operation
3. Say where the result goes, and what it was before

## The same thing, a little later

Written for a machine that does exist, the middle of it is short enough to read aloud:

```js
// The eighth Bernoulli number, the slow and honest way
const numbers = [1];
for (let n = 1; n <= 8; n++) {
  let sum = 0;
  for (let k = 0; k < n; k++) {
    sum += choose(n + 1, k) * numbers[k];
  }
  numbers.push(-sum / (n + 1));
}
```

| Column | Holds | Changes |
| --- | --- | --- |
| `V1` | the number 1 | never |
| `V2` | the number 2 | never |
| `V3` | n | once a round |
| `V24` | the result | at the very end |

### What I would do differently

I would write the index first and the result last. And I would leave a wider margin: the interesting remarks always arrive after the ink has dried.
