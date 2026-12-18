# 🍬 Candy Slots PWA

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![PWA](https://img.shields.io/badge/PWA-ready-green.svg)](https://web.dev/progressive-web-apps/)
[![No Dependencies](https://img.shields.io/badge/dependencies-none-brightgreen.svg)]()

---

## 🇷🇺 Русский

Слот-машина с механикой Pay Anywhere, бомбочками-множителями и фриспинами. Чистый JavaScript, ноль зависимостей. Работает офлайн как PWA.

### ✨ Фичи

- 🎯 **Pay Anywhere** — выигрыш за 8+ одинаковых символов где угодно на сетке 6×5
- 💣 **Бомбочки-множители** x2–x500 с взвешенными вероятностями
- 🎰 **8 типов символов** (эмодзи-конфеты)
- 📊 **Три порога выплат**: 8 / 9 / 10+ совпадений
- 💰 **Покупка бонуса** (100× ставки) и **супер-бонуса** (500×)
- 🔄 **Фриспины** — 10 бесплатных спинов с повышенными шансами на множители
- 🎲 **Автоспин**
- 📜 **История** последних 10 спинов
- 📈 **Статистика**: всего спинов, общий выигрыш, лучший выигрыш
- 💾 **localStorage** — баланс и настройки сохраняются автоматически
- 🔊 **Звуки** через Web Audio API (без внешних файлов)
- 🎨 **Candy-тема** с градиентами, анимациями вращения и подсветкой выигрышей
- 📱 **Полная адаптивность** + PWA (установка на телефон, офлайн-режим)
- ⚡ **Без внешних зависимостей**, без CDN, без реальных денег

### 🚀 Быстрый старт

```bash
git clone https://github.com/1r1shmann/pwa-slot-simulator.git
cd candy-slots-pwa

# Запуск локального сервера:
python -m http.server 8080
# или
npx serve .
# или
php -S localhost:8080
```

Открой `http://localhost:8080` в браузере.

**Как PWA:** Открой сайт → нажми «Установить» / «Добавить на главный экран» → играй офлайн!

### 📁 Структура проекта

```
.
├── index.html       # Разметка и UI
├── style.css        # Стили, анимации, адаптивность
├── game.js          # Вся игровая логика (движок, символы, множители, бонусы, звуки, статистика)
├── sw.js            # Service Worker для офлайн-режима
└── manifest.json    # PWA манифест
```

Всё в **5 файлах**, ноль зависимостей.

### 🎮 Управление

| Кнопка | Действие |
|--------|----------|
| **SPIN** | Одиночный спин |
| **AUTO** | Вкл/выкл автоспин |
| **+/-** | Изменить ставку |
| **MAX** | Максимальная ставка |
| **BUY BONUS** | Купить бонус (100×) |
| **SUPER BONUS** | Купить супер-бонус (500×) |

### 🎯 Механика игры

**Сетка:** 6×5 (30 ячеек), 8 символов (эмодзи)

**Выплаты (Pay Anywhere):**

| Совпадений | Множитель ставки |
|-----------|------------------|
| 8         | 0.5×             |
| 9         | 1×               |
| 10+       | 2×               |

*Итоговый выигрыш = база × ценность символа × сумма множителей бомб*

**Бомбочки-множители:**

| Множитель | Шанс |
|-----------|------|
| x2        | 40%  |
| x3        | 25%  |
| x5        | 15%  |
| x10       | 10%  |
| x25       | 5%   |
| x50       | 3%   |
| x100      | 1.5% |
| x250      | 0.4% |
| x500      | 0.1% |

**Фриспины:**
- Триггер: 4+ скаттера на поле
- Награда: 10 бесплатных спинов
- Особенность: повышенные шансы на большие множители (60% вместо 30%)

**Покупка бонуса:**
- Обычный бонус: 100× текущей ставки → сразу 10 фриспинов
- Супер-бонус: 500× ставки → 10 фриспинов с гарантированной бомбой x10+ каждый спин

### ⚙️ Настройка

Все константы в начале `game.js`:

```javascript
// Символы и их ценности
const SYMBOLS = [
  { emoji: '🍒', value: 0.1 },
  { emoji: '🍋', value: 0.15 },
  // ...
];

// Множители бомб и их веса
const BOMBS = [
  { mult: 2, weight: 40 },
  { mult: 3, weight: 25 },
  // ...
];

// Стоимость бонусов
const BONUS_COST = 100;
const SUPER_BONUS_COST = 500;
```

### 🛠 Технологии

- HTML5
- CSS3 (Grid, Flexbox, анимации, media queries)
- JavaScript ES6+ (классы, async/await)
- Service Worker (офлайн-режим)
- Web App Manifest (PWA)
- LocalStorage (сохранение данных)
- Web Audio API (звуки)

### 📄 Лицензия

MIT — см. файл [LICENSE](LICENSE).

### ⚠️ Дисклеймер

Это симуляция для развлечения. Реальные деньги не используются. Не является азартной игрой. Азартные игры могут вызывать зависимость. Играйте ответственно.

---

## 🇬🇧 English

Slot machine with Pay Anywhere mechanics, bomb multipliers and free spins. Pure JavaScript, zero dependencies. Works offline as a PWA.

### ✨ Features

- 🎯 **Pay Anywhere** — win with 8+ matching symbols anywhere on 6×5 grid
- 💣 **Bomb multipliers** x2–x500 with weighted probabilities
- 🎰 **8 symbol types** (emoji candies)
- 📊 **Three payout tiers**: 8 / 9 / 10+ matches
- 💰 **Buy Bonus** (100× bet) and **Super Bonus** (500×)
- 🔄 **Free Spins** — 10 free spins with enhanced multiplier chances
- 🎲 **Auto Spin**
- 📜 **History** of last 10 spins
- 📈 **Statistics**: total spins, total wins, best win
- 💾 **localStorage** — balance and settings saved automatically
- 🔊 **Sounds** via Web Audio API (no external files)
- 🎨 **Candy theme** with gradients, spin animations and win highlights
- 📱 **Fully responsive** + PWA (installable, offline mode)
- ⚡ **No external dependencies**, no CDN, no real money

### 🚀 Quick Start

```bash
git clone https://github.com/1r1shmann/pwa-slot-simulator.git
cd candy-slots-pwa

# Run local server:
python -m http.server 8080
# or
npx serve .
# or
php -S localhost:8080
```

Open `http://localhost:8080` in your browser.

**As PWA:** Open site → click "Install" / "Add to Home Screen" → play offline!

### 📁 Project Structure

```
.
├── index.html       # Markup and UI
├── style.css        # Styles, animations, responsiveness
├── game.js          # All game logic (engine, symbols, multipliers, bonuses, sounds, stats)
├── sw.js            # Service Worker for offline mode
└── manifest.json    # PWA manifest
```

Everything in **5 files**, zero dependencies.

### 🎮 Controls

| Button | Action |
|--------|--------|
| **SPIN** | Single spin |
| **AUTO** | Toggle auto-spin |
| **+/-** | Change bet |
| **MAX** | Maximum bet |
| **BUY BONUS** | Buy bonus (100×) |
| **SUPER BONUS** | Buy super bonus (500×) |

### 🎯 Game Mechanics

**Grid:** 6×5 (30 cells), 8 symbols (emojis)

**Payouts (Pay Anywhere):**

| Matches | Bet Multiplier |
|---------|---------------|
| 8       | 0.5×          |
| 9       | 1×            |
| 10+     | 2×            |

*Final win = base × symbol value × sum of bomb multipliers*

**Bomb Multipliers:**

| Multiplier | Chance |
|------------|--------|
| x2         | 40%    |
| x3         | 25%    |
| x5         | 15%    |
| x10        | 10%    |
| x25        | 5%     |
| x50        | 3%     |
| x100       | 1.5%   |
| x250       | 0.4%   |
| x500       | 0.1%   |

**Free Spins:**
- Trigger: 4+ scatters on grid
- Reward: 10 free spins
- Feature: enhanced chances for big multipliers (60% instead of 30%)

**Bonus Buy:**
- Regular bonus: 100× current bet → instant 10 free spins
- Super bonus: 500× bet → 10 free spins with guaranteed x10+ bomb each spin

### ⚙️ Configuration

All constants at the top of `game.js`:

```javascript
// Symbols and their values
const SYMBOLS = [
  { emoji: '🍒', value: 0.1 },
  { emoji: '🍋', value: 0.15 },
  // ...
];

// Bomb multipliers and weights
const BOMBS = [
  { mult: 2, weight: 40 },
  { mult: 3, weight: 25 },
  // ...
];

// Bonus costs
const BONUS_COST = 100;
const SUPER_BONUS_COST = 500;
```

### 🛠 Technologies

- HTML5
- CSS3 (Grid, Flexbox, animations, media queries)
- JavaScript ES6+ (classes, async/await)
- Service Worker (offline mode)
- Web App Manifest (PWA)
- LocalStorage (data persistence)
- Web Audio API (sounds)

### 📄 License

MIT — see [LICENSE](LICENSE) file.

### ⚠️ Disclaimer

This is a simulation for entertainment purposes only. No real money involved. Not gambling. Gambling can be addictive. Play responsibly.
