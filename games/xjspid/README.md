# About xjspid

**A JavaScript-based classic Spider Solitaire game**  

![XJSPID_UI](xjspid_ui.jpg)

---

## Introduction

This is a robust Spider Solitaire implementation written in JavaScript, designed for the browser environment. It brings the classic Windows Spider Solitaire experience directly to your browser.

- **Authentic Recreation**: A near-perfect replica of the classic Windows Spider Solitaire, using the original Microsoft shuffle algorithm for guaranteed game replayability.
- **Modern Web Interface**: Utilizes modern web technologies to deliver a clean, responsive, and visually appealing interface.
- **Custom Card Font**: Features a custom-designed font (XJCard) for rendering card numbers and suits.
- **Responsive Design**: Adapts to different screen sizes for optimal play on desktop and mobile devices.
- **Rich Visual Effects**: Includes smooth card movement animations, hint highlighting, and victory celebration.

---

## Game Rules

Spider Solitaire is played with two standard 52-card decks (104 cards total). The goal is to build eight complete in-suit sequences from King down to Ace, which are then automatically removed to the completion area.

### Setup
- **Tableau**: 10 columns dealt 54 cards in total — the first 4 columns receive 6 cards each, the remaining 6 columns receive 5 cards each, with only the top card face-up
- **Stock**: 50 remaining cards dealt in 5 rounds of 10 cards (one card per column per round)
- **Completion Area**: 8 empty slots for finished K-to-A in-suit sequences

### Rules
- **Building on Tableau**: Build down in rank (e.g., 6 on 7), regardless of suit
- **Moving Sequences**: Only same-suit descending sequences can be moved together as a group
- **Empty Columns**: Any card or valid sequence may be placed on an empty tableau column
- **Dealing from Stock**: Click the stock to deal one card to each column; dealing is not allowed while any column is empty
- **Completing a Suit**: When a column forms a same-suit K-to-A sequence of 13 cards, it is automatically moved to the completion area

### Difficulty
- **Beginner (1 Suit)**: Single suit (Spades) × 8 decks — easiest
- **Intermediate (2 Suits)**: Two suits (Spades & Hearts) × 4 decks
- **Advanced (4 Suits)**: All four suits × 2 decks — most challenging

---

## Usage

### Online Play
Simply open the game in your web browser.

### Controls
- **Left Click**: Select a card / Place selected cards
- **Drag & Drop**: Move cards or sequences between columns
- **Double Tap**: Quick move a card to the best available position (mobile)
- **Stock Click**: Deal a new round of cards to all columns
- **Hint Button**: Show possible moves
- **Undo Button**: Undo last move
- **New Game**: Start a new game with a random deal
- **Mobile**: Tap to select/place, drag to move, double tap for quick move

---

## Features

- **Three Difficulties**: Supports 1-suit (Beginner), 2-suit (Intermediate), and 4-suit (Advanced) modes
- **Deadlock Detection**: Alerts when no moves are available
- **Game Statistics**: Tracks played games, wins, win rate, win/lose streaks, and high scores per difficulty
- **Game Selection**: Replay any game by its game number
- **Hint System**: Shows valid moves with visual highlighting
- **Unlimited Undo**: Full move history with unlimited undo
- **Responsive Layout**: Adapts to various screen sizes and orientations
- **Multi-language Support**: Chinese (Simplified) and English
- **Sound Effects**: Card dealing, selection, movement, and victory sounds with toggle
- **Save/Load**: Automatically saves game progress
- **PWA Support**: Installable as a Progressive Web App for offline play

---

## Development

### Build Instructions
- **Development**: `npm run dev`
- **Production Build**: `npm run build`
- **PWA Build**: `npm run build:pwa`

---

## License
This project is licensed under [MIT License](LICENSE). All code in this repository are free to use, modify, and distribute under the terms of this license.

---

## Contact
**E-mail**: [Send Email](mailto:newxhbl@hotmail.com?subject=[xjspid]%20Inquiry)
