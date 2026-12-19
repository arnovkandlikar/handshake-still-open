# Still open? A Handshake prototype

Some jobs look open on Handshake after the employer has already closed them. This prototype lets a student say so in one click. Handshake then checks the employer's page and warns the next student before they spend time applying.

**Live link:** https://arnovkandlikar.github.io/handshake-still-open/
Everything in it is made up: the student, companies, jobs and reports. It isn't connected to Handshake.

## Why I picked this

I've run into this myself, and it's a common problem: a job looks open on Handshake, then the employer's site says it's closed. [Other students have described the same thing](https://thegreyhound.org/19535/opinion/is-handshake-reliable-for-students-searching-for-internships/).

I chose it over employers not replying, which a prototype can't fix, and application tracking, which Handshake launched in October 2026.

## What it does

1. You open a job and click **Apply externally**.
2. The employer's site says the position is closed.
3. Back on Handshake, "Did you apply to this job?" has a new answer: **It was closed**.
4. Handshake checks the employer's page right away. If it's closed, the job is labelled "Closed" after that one report, and you see similar jobs to try.

Answering **Yes, I applied** helps too: it marks the job "Confirmed open" for everyone else.

### Could people fake it?

A report doesn't flag a job by itself. It only tells Handshake where to look.

| The employer's page | What happens | Try it on |
|---|---|---|
| Says it's closed | Flagged after one report | Northpeak Outdoors |
| Still taking applications | Nothing, however many people report it | Lumen Ledger |
| Can't be read, because it needs a sign-in | The employer is asked, and it's flagged once three students say the same | Orbit Transit |

The last case is the weakest, since three friends could still team up. That's why it only adds a warning: the job stays up, and students can still open the employer's site.

Handshake already shows "Job no longer available" when a job closes on Handshake itself. This covers the other case, where only the employer's site knows. Today the closest option is "Flag or report employer", and none of its seven reasons is "this job is closed" (checked December 2026).

## Run it

There is nothing to install. Open `index.html` in a browser, or run:

```bash
python3 -m http.server 4173
```

Then go to http://localhost:4173. Use **Reset demo** at the top to start over, or add `?fail` to the address to see the error state.

To test the flagging rules (needs Node):

```bash
node --test
```

## How I used AI

I used Claude Code to research student complaints, write the code and test it.

**My rules for working with it here:**

- Made-up data only, with nothing copied from my account.
- It can look around Handshake, but it can't apply to jobs, message anyone or submit anything.
- Nothing goes public until I say yes.

**One output I changed:** the AI's first version flagged a job once three students reported it. I pushed back, because people could fake that, and waiting for three reports is too slow. Now one report triggers a check of the employer's page, and three reports is only the backup.

## A choice in how the code works

The app never stores "this job is closed". It stores what happened (a report, a page check, an application, an employer confirming) and works out the label from that each time, in `freshness.js`. So undoing an answer, an employer confirming, or old reports expiring all work without extra code, and the rules can be tested without opening the page.

| File | What's in it |
|---|---|
| `freshness.js` | The rules for when a job counts as open or closed |
| `data.js` | Made-up jobs and their history |
| `app.js` | The screens, clicks and pretend server |
| `styles.css` | The look, measured from Handshake's job search page |

## Assumptions

- Handshake could read most employers' job pages to see if they're closed. The check is faked here: each made-up job has a set answer in `data.js`.
- Three reports (when a page can't be read) and two weeks (how long a report counts) are guesses to test with real data.
- Each student gets one answer per job.
- I based the "Did you apply?" step on Handshake's help article, because seeing the real one means starting a real application.
- Menus that aren't part of the idea, like Location and Share, just say so when clicked.
- Handshake would ask the employer to confirm. The prototype says this happened but doesn't send anything.
- The server is faked with a short delay, and answers are saved in your browser only.
- Handshake's font is licensed, so this uses Schibsted Grotesk, a similar free one.

## How I'd tell if it works

- **Main measure:** the share of "Apply externally" clicks that end in "It was closed". It should fall for students who can see the labels, compared with students who can't.
- **Watch out for:** jobs that get flagged and then confirmed open by the employer. If that happens often, the page check is misreading sites or three reports is too few.
