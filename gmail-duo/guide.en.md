# Poly Duo A — two independent minds, one stronger idea

**A · Gmail**: give one task to two of your AIs; each writes its own idea into your Gmail as a draft, then the first combines the best of both. Every run leaves four drafts: `Poly Duo | <ID> | TASK`, `… | A`, `… | B`, `… | FINAL`. **B · Shortcut** is the original iPhone/Android route.

## Before the first run (once)

Connect the same Gmail account in both apps: in Claude — Settings → Connectors → Gmail; in ChatGPT — Settings → Connectors (Apps) → Gmail. Allow reading and creating drafts.

## Three steps (A1: Claude → ChatGPT → Claude)

1. **Claude** — copy the START command below, put your task in place of `[YOUR TASK]` and send it. Claude saves TASK and its own idea A, then gives you two commands: SECOND for ChatGPT and a FINISH line for itself.
2. **ChatGPT** — open a fresh chat outside any shared project and paste the SECOND command Claude gave you. ChatGPT reads only TASK and saves its own idea B. If it shows its answer instead of saving it, copy that answer.
3. **Claude** — return to the first chat and paste the FINISH line. If ChatGPT showed its answer instead of saving it, paste that answer right below the FINISH line: it counts as B. Claude saves FINAL and shows the combined result.

## START command

__START__

A2 (ChatGPT → Claude → ChatGPT), A3 (any two AIs you choose), Check mode for facts, starting from your own existing draft and resuming a run by its ID are in the [helper page](https://github.com/vadimchernets/poly-duo/blob/main/docs/gmail-duo.html) (download it and open in a browser); it gives all three commands with the ID already filled in.

## If an AI can't reach Gmail

- The second AI can't read Gmail: give it only the original task, in a fresh chat.
- An AI can't save a draft: paste its answer under the next command (B goes under FINISH). Or save it yourself: Gmail → Compose, leave the recipient empty, paste the exact subject and body, close.
- Want the two ideas side by side, without combining? Once both are ready, ask the first AI to show A and B as they are.
- Hit a limit or changed chats: keep the run ID and continue the same step later (the helper's "Resume a run"). A new pair, task or mode is a new run.

[Complete AI protocol](https://github.com/vadimchernets/poly-duo/blob/main/gmail-duo/protocol.en.md) · [Plain text command](gmail-duo-commands.en.txt) · [Original B setup](https://github.com/vadimchernets/poly-duo#install-in-60-seconds) · [Russian](gmail-duo.ru.md)
