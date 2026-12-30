---
date: 2026-12-28T18:00:00Z
updated: 2026-12-29T09:00:00Z
title: "The program in Note G"
summary: "In 1843 Ada Lovelace published step by step instructions for a machine that was never built. They still work, apart from one fraction."
category:
  - note-g
  - computing
---

In 1843 Ada Lovelace published a translation of Luigi Menabrea’s paper on Charles Babbage’s Analytical Engine, and added seven notes of her own, A to G. The last one, [Note G](https://www.fourmilab.ch/babbage/sketch.html), sets out how the engine would calculate the numbers of Bernoulli. The engine was never built, so nobody could run it.

## A table instead of a machine

The method is given as a large table with one row for each of 25 operations. A row says which columns of the engine the operation reads, which ones receive the result, and what they hold afterwards.

![A printed table with 25 numbered rows of operations and columns for data, working variables and results](../../demo/media/diagram.jpg)

> The Analytical Engine has no pretensions whatever to originate anything. It can do whatever we know how to order it to perform.

That sentence is from the start of the same note. What follows it is an order for the machine, in three parts:

1. Put the starting numbers on their columns
2. Work out one coefficient after another, repeating the same group of operations
3. Move the result to a column of its own, and begin again for the next number

## The same formula, today

This is formula (8.) of the note, solved for the newest number each time round:

```js
// Each number is worked out from all the ones before it.
function numbersOfBernoulli(count) {
  const numbers = [];
  for (let n = 1; n <= count; n++) {
    let sum = -(2 * n - 1) / (2 * (2 * n + 1));
    let factor = n;
    numbers.forEach((number, i) => {
      sum += factor * number;
      factor *= (2 * n - 1 - 2 * i) / (3 + 2 * i);
      factor *= (2 * n - 2 - 2 * i) / (4 + 2 * i);
    });
    numbers.push(-sum);
  }
  return numbers;
}

numbersOfBernoulli(4); // 1/6, -1/30, 1/42, -1/30
```

The note calls these four B<sub>1</sub>, B<sub>3</sub>, B<sub>5</sub> and B<sub>7</sub>. Today they are numbered 2, 4, 6 and 8. Its table works out the last of them:

| Column | Holds |
| --- | --- |
| `V1` | the number 1 |
| `V2` | the number 2 |
| `V3` | n, which is 4 here |
| `V21`, `V22`, `V23` | the three numbers already known |
| `V24` | the result |

### The mistake in row 4

The printed table divides the wrong way round in its fourth operation. Sinclair Target, who [translated the program into C](https://twobithistory.org/2018/08/18/ada-lovelace-note-g.html), found it because his own version gave a wrong answer. It may be the printer’s mistake rather than hers.
